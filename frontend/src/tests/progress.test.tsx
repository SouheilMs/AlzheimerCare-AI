import { fireEvent, screen, waitFor } from '@testing-library/react'
import { gamesApi } from '../api/gamesApi'
import App from '../App'
import type { GameProgress, GameProgressResponse } from '../types'
import { mockUsers } from '../mocks/auth'
import { renderWithProviders } from './testUtils'

vi.mock('../api/gamesApi', () => ({
  gamesApi: {
    getProgress: vi.fn(),
    getPatientProgress: vi.fn(),
    listSessions: vi.fn(),
    submitSession: vi.fn(),
  },
}))

const game: GameProgress = {
  game_type: 'memory_pairs',
  sessions: 2,
  best_score: 80,
  average_score: 75,
  last_session: { score: 80, played_at: '2026-11-29T12:00:00Z', difficulty: 'easy' },
  weekly: [
    { week_start: '2026-11-09', average_score: 70, sessions: 1 },
    { week_start: '2026-11-16', average_score: 80, sessions: 1 },
  ],
  trend: 'improving',
  difficulties: [
    {
      difficulty: 'easy',
      sessions: 2,
      best_score: 80,
      average_score: 75,
      last_session: { score: 80, played_at: '2026-11-29T12:00:00Z', difficulty: 'easy' },
      weekly: [
        { week_start: '2026-11-09', average_score: 70, sessions: 1 },
        { week_start: '2026-11-16', average_score: 80, sessions: 1 },
      ],
      trend: 'improving',
    },
    {
      difficulty: 'medium',
      sessions: 0,
      best_score: null,
      average_score: null,
      last_session: null,
      weekly: [],
      trend: 'stable',
    },
    {
      difficulty: 'hard',
      sessions: 0,
      best_score: null,
      average_score: null,
      last_session: null,
      weekly: [],
      trend: 'stable',
    },
  ],
}

const populatedProgress: GameProgressResponse = {
  period_days: 90,
  games: [game],
  suggested_difficulty: { memory_pairs: 'medium' },
}

describe('Patient progress page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(gamesApi.listSessions).mockResolvedValue([])
  })

  it('shows a loading state', () => {
    vi.mocked(gamesApi.getProgress).mockImplementation(() => new Promise(() => {}))
    renderWithProviders(<App />, '/patient/progress', mockUsers.patient)

    expect(screen.getByLabelText('Chargement de la progression')).toBeInTheDocument()
  })

  it('shows an empty state without recorded sessions', async () => {
    vi.mocked(gamesApi.getProgress).mockResolvedValue({
      period_days: 90,
      games: [],
      suggested_difficulty: {},
    })
    renderWithProviders(<App />, '/patient/progress', mockUsers.patient)

    expect(await screen.findByText('Aucune partie enregistrée')).toBeInTheDocument()
  })

  it('renders statistics and weekly progress data', async () => {
    vi.mocked(gamesApi.getProgress).mockResolvedValue(populatedProgress)
    renderWithProviders(<App />, '/patient/progress', mockUsers.patient)

    expect(await screen.findByText('Meilleur score')).toBeInTheDocument()
    expect(screen.getByText('80')).toBeInTheDocument()
    expect(screen.getByText('75')).toBeInTheDocument()
    expect(screen.getByText('Évolution hebdomadaire')).toBeInTheDocument()
  })

  it('offers retry on failure and reloads the data', async () => {
    vi.mocked(gamesApi.getProgress)
      .mockRejectedValueOnce(new Error('Connexion interrompue'))
      .mockResolvedValueOnce(populatedProgress)
    renderWithProviders(<App />, '/patient/progress', mockUsers.patient)

    await screen.findByText('Impossible de charger cette section')
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))

    await waitFor(() => expect(gamesApi.getProgress).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('Meilleur score')).toBeInTheDocument()
  })
})
