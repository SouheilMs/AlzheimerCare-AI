import type { ProfileData, ProfileUpdate } from '../types'
import { API_BASE_URL, requestJson, type AuthTokenAdapter } from './client'

const profileUrl = `${API_BASE_URL}/api/auth/profile/`

export const profileApi = {
  getProfile: (auth: AuthTokenAdapter) =>
    requestJson<ProfileData>(profileUrl, { method: 'GET' }, auth),
  updateProfile: (payload: ProfileUpdate, auth: AuthTokenAdapter) =>
    requestJson<ProfileData>(
      profileUrl,
      { method: 'PATCH', body: JSON.stringify(payload) },
      auth,
    ),
}
