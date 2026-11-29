import { useQuery } from '@tanstack/react-query'
import { gamesApi } from '../api/gamesApi'
import type { GameSessionFilters } from '../types'
import { useAuthAdapter } from './useAuthAdapter'

export const useGameSessions = (filters: GameSessionFilters = {}) => {
  const auth = useAuthAdapter()
  return useQuery({
    queryKey: ['games', 'sessions', filters],
    queryFn: () => gamesApi.listSessions(filters, auth),
  })
}
