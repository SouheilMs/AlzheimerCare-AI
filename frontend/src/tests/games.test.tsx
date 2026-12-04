import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { gamesApi } from '../api/gamesApi'
import App from '../App'
import type { GameProgressResponse, GameSession } from '../types'
import { mockUsers } from '../mocks/auth'
import { renderWithProviders } from './testUtils'

vi.mock('../api/gamesApi', () => ({
  gamesApi: {
    getProgress: vi.fn(),
    listSessions: vi.fn(),
    submitSession: vi.fn(),
  },
}))

const emptyProgress: GameProgressResponse = {
  period_days: 90,
  games: [],
  suggested_difficulty: {
    memory_pairs: 'easy',
    sequence_recall: 'easy',
    word_recall: 'easy',
  },
}

const savedSession: GameSession = {
  id: 21,
  game_type: 'word_recall',
  difficulty: 'easy',
  score: 100,
  accuracy: 1,
  duration_seconds: 30,
  errors: 0,
  items_total: 5,
  completed: true,
  raw_result: { words_recalled: 5, words_total: 5, errors: 0, duration_seconds: 30 },
  played_at: '2026-11-29T12:00:00Z',
}

describe('Patient cognitive games', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(gamesApi.getProgress).mockResolvedValue(emptyProgress)
    vi.mocked(gamesApi.listSessions).mockResolvedValue([])
    vi.mocked(gamesApi.submitSession).mockResolvedValue(savedSession)
  })

  it('lets the patient choose a level and start a game', async () => {
    const user = userEvent.setup()
    renderWithProviders(<App />, '/patient/games', mockUsers.patient)

    await screen.findByRole('heading', { name: 'Paires de cartes' })
    await user.click(screen.getAllByRole('button', { name: 'Difficile' })[0])
    await user.click(screen.getAllByRole('button', { name: /Jouer/ })[0])

    expect(await screen.findByRole('region', { name: 'Jeu des paires de cartes' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Carte \d+ cachée/ })).toHaveLength(12)
  })

  it('submits the finished word recall result to the API', async () => {
    const user = userEvent.setup()
    renderWithProviders(<App />, '/patient/games', mockUsers.patient)

    await user.click(await screen.findByRole('button', { name: /Étape 2/ }))
    await screen.findByRole('heading', { name: 'Rappel de mots' })
    await user.click(screen.getAllByRole('button', { name: /Jouer/ })[1])

    const game = await screen.findByRole('region', { name: 'Jeu de rappel de mots' })
    const targets = within(game)
      .getAllByRole('button')
      .filter((button) => button.hasAttribute('aria-pressed'))
      .map((button) => button.lastElementChild?.textContent ?? '')

    await user.click(screen.getByRole('button', { name: /J’ai mémorisé/ }))
    for (const word of targets) {
      await user.click(screen.getByRole('button', { name: word }))
    }
    await user.click(screen.getByRole('button', { name: /Terminer/ }))

    await waitFor(() => expect(gamesApi.submitSession).toHaveBeenCalledTimes(1))
    expect(gamesApi.submitSession).toHaveBeenCalledWith(
      expect.objectContaining({
        game_type: 'word_recall',
        difficulty: 'easy',
        raw_result: expect.objectContaining({
          words_recalled: 5,
          words_total: 5,
          errors: 0,
          duration_seconds: expect.any(Number),
        }),
      }),
      expect.any(Object),
    )
    expect(await screen.findByText('Votre score : 100 / 100')).toBeInTheDocument()
  })
})