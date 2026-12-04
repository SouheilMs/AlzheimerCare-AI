import type { ProfileData } from '../../types'

export interface ProfileFormValues {
  first_name: string
  last_name: string
  phone: string
  address: string
  emergency_contact_name: string
  emergency_contact_phone: string
  preferred_language: 'fr' | 'en' | 'ar'
  specialty: string
  bio: string
  availability: string
  department: string
  birth_date: string
}

export type ProfileFieldErrors = Partial<Record<keyof ProfileFormValues, string>>

export interface ProfileFieldsProps {
  profile: ProfileData
  values: ProfileFormValues
  errors: ProfileFieldErrors
  onChange: (field: keyof ProfileFormValues, value: string) => void
}

export const profileRoleLabels = {
  patient: 'Patient',
  doctor: 'Médecin',
  admin: 'Administrateur',
} as const
