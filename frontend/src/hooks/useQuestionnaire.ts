import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { gamesApi } from '../api/gamesApi'
import type { Difficulty, GameResultPayload, ReferenceProfile } from '../types'
import { useAuthAdapter } from './useAuthAdapter'

export const useQuestionnaire = (difficulty: Difficulty) => {
  const auth = useAuthAdapter()
  return useQuery({
    queryKey: ['games', 'questionnaire', difficulty],
    queryFn: () => gamesApi.getQuestionnaire(difficulty, auth),
  })
}

export const useSubmitQuestionnaire = () => {
  const auth = useAuthAdapter()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Extract<GameResultPayload, { game_type: 'personal_questionnaire' }>) =>
      gamesApi.submitSession(payload, auth),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['games'] }),
  })
}

export const useReferenceProfile = (patientId: number | null) => {
  const auth = useAuthAdapter()
  return useQuery({
    queryKey: ['games', 'reference-profile', patientId],
    queryFn: () => {
      if (patientId === null) throw new Error('Patient profile is unavailable')
      return gamesApi.getReferenceProfile(patientId, auth)
    },
    enabled: patientId !== null,
  })
}

export const useUpdateReferenceProfile = (patientId: number) => {
  const auth = useAuthAdapter()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (profile: Partial<ReferenceProfile>) =>
      gamesApi.updateReferenceProfile(patientId, profile, auth),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['games', 'reference-profile', patientId] }),
  })
}
