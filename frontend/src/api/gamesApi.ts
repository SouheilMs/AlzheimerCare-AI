import type {
  GameProgressResponse,
  GameResultPayload,
  GameSession,
  GameSessionFilters,
  GameType,
} from '../types'
import { API_BASE_URL, requestJson, type AuthTokenAdapter } from './client'

const base = `${API_BASE_URL}/api/games/`

export const gamesApi = {
  submitSession: (payload: GameResultPayload, auth: AuthTokenAdapter) =>
    requestJson<GameSession>(base, { method: 'POST', body: JSON.stringify(payload) }, auth),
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
