import { useQuery } from '@tanstack/react-query'
import { gamesApi } from '../api/gamesApi'
import type { GameType } from '../types'
import { useAuthAdapter } from './useAuthAdapter'

export const useGameProgress = (gameType?: GameType, periodDays = 90) => {
  const auth = useAuthAdapter()
  return useQuery({
    queryKey: ['games', 'progress', gameType ?? 'all', periodDays],
    queryFn: () => gamesApi.getProgress(auth, gameType, periodDays),
  })
}
