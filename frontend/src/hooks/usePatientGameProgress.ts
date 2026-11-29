import { useQuery } from '@tanstack/react-query'
import { gamesApi } from '../api/gamesApi'
import type { GameType } from '../types'
import { useAuthAdapter } from './useAuthAdapter'

export const usePatientGameProgress = (
  patientId: string | number,
  gameType?: GameType,
  periodDays = 90,
) => {
  const auth = useAuthAdapter()
  return useQuery({
    queryKey: ['games', 'patient-progress', patientId, gameType ?? 'all', periodDays],
    queryFn: () => gamesApi.getPatientProgress(patientId, auth, gameType, periodDays),
    enabled: Boolean(patientId),
  })
}
