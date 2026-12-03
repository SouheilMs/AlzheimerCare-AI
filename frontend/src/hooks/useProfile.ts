import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { profileApi } from '../api/profileApi'
import type { ProfileUpdate } from '../types'
import { useAuthAdapter } from './useAuthAdapter'

export const profileQueryKey = ['profile'] as const

export const useProfile = () => {
  const auth = useAuthAdapter()
  return useQuery({
    queryKey: profileQueryKey,
    queryFn: () => profileApi.getProfile(auth),
  })
}

export const useUpdateProfile = () => {
  const auth = useAuthAdapter()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ProfileUpdate) => profileApi.updateProfile(payload, auth),
    onSuccess: (profile) => {
      queryClient.setQueryData(profileQueryKey, profile)
    },
  })
}
