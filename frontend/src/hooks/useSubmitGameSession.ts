import { useMutation, useQueryClient } from '@tanstack/react-query'
import { gamesApi } from '../api/gamesApi'
import type { GameResultPayload } from '../types'
import { useAuthAdapter } from './useAuthAdapter'

export const useSubmitGameSession = () => {
  const auth = useAuthAdapter()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: GameResultPayload) => gamesApi.submitSession(payload, auth),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['games'] })
    },
  })
}
