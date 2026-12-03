import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { gamesApi } from '../api/gamesApi'
import { QuestionnaireGame } from '../components/games/QuestionnaireGame'
import { SudokuGame } from '../components/games/SudokuGame'
import type { PublicQuestion, SudokuPuzzle } from '../types'
import { mockUsers } from '../mocks/auth'
import { renderWithProviders } from './testUtils'

vi.mock('../api/gamesApi', () => ({
  gamesApi: {
    getQuestionnaire: vi.fn(),
    getSudoku: vi.fn(),
    submitSudokuHint: vi.fn(),
  },
}))

const questionnaireQuestions: PublicQuestion[] = [
  { id: 'first_name', text: 'Quel est votre prénom ?', answer_type: 'text', options: [], hint: 'Prenez votre temps.' },
  { id: 'current_season', text: 'Quelle saison sommes-nous ?', answer_type: 'choice', options: ['Été', 'Hiver'], hint: '' },
]

const puzzle: SudokuPuzzle = {
  puzzle_id: 'signed-puzzle',
  size: 4,
  grid: [
    [1, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
}

describe('Personal questionnaire activity', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(gamesApi.getQuestionnaire).mockResolvedValue({ questions: questionnaireQuestions })
  })

  it('shows one question, allows passing, and submits only the answered question', async () => {
    const user = userEvent.setup()
    const onFinish = vi.fn()
    renderWithProviders(
      <QuestionnaireGame difficulty="medium" onFinish={onFinish} onCompleteProfile={vi.fn()} />,
      '/patient/games',
      mockUsers.patient,
    )

    expect(await screen.findByText('Quel est votre prénom ?')).toBeInTheDocument()
    expect(screen.queryByText('Quelle saison sommes-nous ?')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Passer' }))
    expect(await screen.findByText('Quelle saison sommes-nous ?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Été' }))
    await user.click(screen.getByRole('button', { name: 'Terminer' }))

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({
      game_type: 'personal_questionnaire',
      difficulty: 'medium',
      answers: { current_season: 'Été' },
      duration_seconds: expect.any(Number),
    }))
  })

  it('invites patients with an empty profile to complete it without hiding time questions', async () => {
    vi.mocked(gamesApi.getQuestionnaire).mockResolvedValue({
      questions: [questionnaireQuestions[1]],
    })
    renderWithProviders(
      <QuestionnaireGame difficulty="easy" onFinish={vi.fn()} onCompleteProfile={vi.fn()} />,
      '/patient/games',
      mockUsers.patient,
    )
    expect(await screen.findByText('Votre profil de référence est vide')).toBeInTheDocument()
    expect(screen.getByText('Quelle saison sommes-nous ?')).toBeInTheDocument()
    expect(screen.queryByText(/ne sert pas|diagnostic|risque|échec|mauvaise réponse/i)).not.toBeInTheDocument()
  })
})

describe('Sudoku activity', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(gamesApi.getSudoku).mockResolvedValue(puzzle)
  })

  it('locks given cells, supports keyboard movement, and lets the player erase an entry', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <SudokuGame difficulty="easy" onFinish={vi.fn()} />,
      '/patient/games',
      mockUsers.patient,
    )

    const givenCell = await screen.findByRole('gridcell', { name: /Ligne 1, colonne 1/ })
    expect(givenCell).toHaveAttribute('aria-readonly', 'true')
    await user.click(givenCell)
    await user.click(screen.getByRole('button', { name: '2' }))
    expect(givenCell).toHaveTextContent('1')

    const openCell = screen.getByRole('gridcell', { name: 'Ligne 1, colonne 2' })
    await user.click(openCell)
    fireEvent.keyDown(openCell, { key: 'ArrowRight' })
    expect(screen.getByRole('gridcell', { name: 'Ligne 1, colonne 3' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(screen.getByRole('gridcell', { name: 'Ligne 1, colonne 3' }), { key: 'ArrowRight' })
    expect(screen.getByRole('gridcell', { name: 'Ligne 1, colonne 4' })).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('gridcell', { name: 'Ligne 1, colonne 2' }))
    await user.click(screen.getByRole('button', { name: '1' }))
    expect(await screen.findByText('Ce chiffre apparaît déjà dans la ligne/colonne.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Effacer la case' }))
    await waitFor(() => expect(screen.queryByText('Ce chiffre apparaît déjà dans la ligne/colonne.')).not.toBeInTheDocument())
  })

  it('requests a hint and submits the signed puzzle payload', async () => {
    const user = userEvent.setup()
    const onFinish = vi.fn()
    vi.mocked(gamesApi.submitSudokuHint).mockResolvedValue({
      puzzle_id: 'signed-puzzle-with-hint',
      grid: [[1, 2, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
      row: 0,
      column: 1,
      value: 2,
      hints_used: 1,
    })
    renderWithProviders(
      <SudokuGame difficulty="easy" onFinish={onFinish} />,
      '/patient/games',
      mockUsers.patient,
    )
    await screen.findByRole('grid', { name: 'Grille de Sudoku 4 par 4' })
    await user.click(screen.getByRole('button', { name: 'Indice' }))
    await waitFor(() => expect(gamesApi.submitSudokuHint).toHaveBeenCalledWith(
      { puzzle_id: 'signed-puzzle', grid: puzzle.grid },
      expect.any(Object),
    ))
    await waitFor(() => expect(screen.getByRole('gridcell', { name: 'Ligne 1, colonne 2' })).toHaveTextContent('2'))
    await user.click(screen.getByRole('button', { name: 'Terminer' }))
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({
      game_type: 'sudoku',
      puzzle_id: 'signed-puzzle-with-hint',
      hints_used: 1,
      grid: expect.arrayContaining([expect.arrayContaining([1, 2, 0, 0])]),
    }))
  })
})
