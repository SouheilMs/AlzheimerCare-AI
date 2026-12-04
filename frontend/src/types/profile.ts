import type { UserRole } from './auth'

export interface BaseProfile {
  email: string
  first_name: string
  last_name: string
  role: UserRole
}

export interface PatientProfileData extends BaseProfile {
  role: 'patient'
  pseudonym: string
  birth_date: string | null
  phone: string
  address: string
  emergency_contact_name: string
  emergency_contact_phone: string
  preferred_language: 'fr' | 'en' | 'ar'
}

export interface DoctorProfileData extends BaseProfile {
  role: 'doctor'
  specialty: string
  license_number: string
  phone: string
  bio: string
  availability: string
}

export interface AdminProfileData extends BaseProfile {
  role: 'admin'
  phone: string
  department: string
}

export type ProfileData = PatientProfileData | DoctorProfileData | AdminProfileData

export interface PatientProfileUpdate {
  first_name?: string
  last_name?: string
  phone?: string
  address?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  preferred_language?: 'fr' | 'en' | 'ar'
  birth_date?: string | null
}

export interface DoctorProfileUpdate {
  first_name?: string
  last_name?: string
  specialty?: string
  phone?: string
  bio?: string
  availability?: string
}

export interface AdminProfileUpdate {
  first_name?: string
  last_name?: string
  phone?: string
  department?: string
}

export type ProfileUpdate = PatientProfileUpdate | DoctorProfileUpdate | AdminProfileUpdate
