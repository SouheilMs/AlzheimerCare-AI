import type {
  GameProgressResponse,
  GameResultPayload,
  GameSession,
  GameSessionFilters,
  GameType,
  QuestionnaireQuestionsResponse,
  ReferenceProfile,
  SudokuHintResponse,
  SudokuPuzzle,
} from '../types'
import { API_BASE_URL, requestJson, type AuthTokenAdapter } from './client'

const base = `${API_BASE_URL}/api/games/`

export const gamesApi = {
  submitSession: (payload: GameResultPayload, auth: AuthTokenAdapter) => {
    if (payload.game_type === 'personal_questionnaire') {
      return requestJson<GameSession>(
        `${base}questionnaire/submit/`,
        {
          method: 'POST',
          body: JSON.stringify({
            difficulty: payload.difficulty,
            answers: payload.answers,
            duration_seconds: payload.duration_seconds,
          }),
        },
        auth,
      )
    }
    if (payload.game_type === 'sudoku') {
      return requestJson<GameSession>(
        `${base}sudoku/submit/`,
        { method: 'POST', body: JSON.stringify(payload) },
        auth,
      )
    }
    return requestJson<GameSession>(base, { method: 'POST', body: JSON.stringify(payload) }, auth)
  },
  getQuestionnaire: (difficulty: string, auth: AuthTokenAdapter) =>
    requestJson<QuestionnaireQuestionsResponse>(
      `${base}questionnaire/?difficulty=${encodeURIComponent(difficulty)}`,
      { method: 'GET' },
      auth,
    ),
  getSudoku: (difficulty: string, auth: AuthTokenAdapter) =>
    requestJson<SudokuPuzzle>(
      `${base}sudoku/new/?difficulty=${encodeURIComponent(difficulty)}`,
      { method: 'GET' },
      auth,
    ),
  submitSudokuHint: (payload: { puzzle_id: string; grid: number[][] }, auth: AuthTokenAdapter) =>
    requestJson<SudokuHintResponse>(
      `${base}sudoku/hint/`,
      { method: 'POST', body: JSON.stringify(payload) },
      auth,
    ),
  getReferenceProfile: (patientId: number, auth: AuthTokenAdapter) =>
    requestJson<ReferenceProfile>(
      `${API_BASE_URL}/api/patients/${patientId}/reference-profile/`,
      { method: 'GET' },
      auth,
    ),
  updateReferenceProfile: (patientId: number, profile: Partial<ReferenceProfile>, auth: AuthTokenAdapter) =>
    requestJson<ReferenceProfile>(
      `${API_BASE_URL}/api/patients/${patientId}/reference-profile/`,
      { method: 'PUT', body: JSON.stringify(profile) },
      auth,
    ),
  listSessions: (filters: GameSessionFilters = {}, auth: AuthTokenAdapter) => {
    const query = new URLSearchParams()
    if (filters.game_type) query.set('game_type', filters.game_type)
    if (filters.difficulty) query.set('difficulty', filters.difficulty)
    if (filters.limit !== undefined) query.set('limit', String(filters.limit))
    const suffix = query.size > 0 ? `sessions/?${query.toString()}` : 'sessions/'
    return requestJson<GameSession[]>(`${base}${suffix}`, { method: 'GET' }, auth)
  },
  getProgress: (auth: AuthTokenAdapter, gameType?: GameType, periodDays = 90) => {
    const query = new URLSearchParams({ period_days: String(periodDays) })
    if (gameType) query.set('game_type', gameType)
    return requestJson<GameProgressResponse>(
      `${base}progress/?${query.toString()}`,
      { method: 'GET' },
      auth,
    )
  },
  getPatientProgress: (patientId: string | number, auth: AuthTokenAdapter, gameType?: GameType, periodDays = 90) => {
    const query = new URLSearchParams({ period_days: String(periodDays) })
    if (gameType) query.set('game_type', gameType)
    return requestJson<GameProgressResponse>(
      `${API_BASE_URL}/api/patients/${encodeURIComponent(String(patientId))}/games/progress/?${query.toString()}`,
      { method: 'GET' },
      auth,
    )
  },
}
