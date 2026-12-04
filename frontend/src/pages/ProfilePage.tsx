import { useEffect, useState, type FormEvent } from 'react'
import { AppShell } from '../components/layout/AppShell'
import {
  AdminProfileFields,
  DoctorProfileFields,
  PatientProfileFields,
  ProfileForm,
  ProfileHeader,
  type ProfileFieldErrors,
  type ProfileFormValues,
} from '../components/profile'
import { Skeleton, WidgetError } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { useProfile, useUpdateProfile } from '../hooks/useProfile'
import type { ProfileData, ProfileUpdate } from '../types'

const emptyValues: ProfileFormValues = {
  first_name: '',
  last_name: '',
  phone: '',
  address: '',
  emergency_contact_name: '',
  emergency_contact_phone: '',
  preferred_language: 'fr',
  specialty: '',
  bio: '',
  availability: '',
  department: '',
  birth_date: '',
}


const valuesFromProfile = (profile: ProfileData): ProfileFormValues => ({
  ...emptyValues,
  first_name: profile.first_name,
  last_name: profile.last_name,
  phone: profile.phone,
    ...(profile.role === 'patient'
    ? {
        address: profile.address,
        emergency_contact_name: profile.emergency_contact_name,
        emergency_contact_phone: profile.emergency_contact_phone,
        preferred_language: profile.preferred_language,
        birth_date: profile.birth_date ?? '',
      }
    : {}),
  ...(profile.role === 'doctor'
    ? {
        specialty: profile.specialty,
        bio: profile.bio,
        availability: profile.availability,
      }
    : {}),
  ...(profile.role === 'admin' ? { department: profile.department } : {}),
})

const fieldLimits: Partial<Record<keyof ProfileFormValues, number>> = {
  first_name: 150,
  last_name: 150,
  phone: 32,
  address: 255,
  emergency_contact_name: 150,
  emergency_contact_phone: 32,
  specialty: 120,
  bio: 2000,
  availability: 500,
  department: 120,
}

const validate = (values: ProfileFormValues): ProfileFieldErrors => {
  const errors: ProfileFieldErrors = {}
  for (const [field, limit] of Object.entries(fieldLimits)) {
    const key = field as keyof ProfileFormValues
    if (limit && values[key].length > limit) {
      errors[key] = `Maximum ${limit} caractères.`
    }
  }
  for (const field of ['phone', 'emergency_contact_phone'] as const) {
    const phone = values[field].trim()
    if (phone && (!/^\+?[0-9\s().-]+$/.test(phone) || phone.replace(/\D/g, '').length < 5)) {
      errors[field] = 'Saisissez un numéro de téléphone valide.'
    }
  }
  return errors
}

const updateForProfile = (profile: ProfileData, values: ProfileFormValues): ProfileUpdate => {
  const common = { first_name: values.first_name, last_name: values.last_name }
    if (profile.role === 'patient') {
    return {
      ...common,
      phone: values.phone,
      address: values.address,
      emergency_contact_name: values.emergency_contact_name,
      emergency_contact_phone: values.emergency_contact_phone,
      preferred_language: values.preferred_language,
      birth_date: values.birth_date || null,
    }
  }
  if (profile.role === 'doctor') {
    return {
      ...common,
      specialty: values.specialty,
      phone: values.phone,
      bio: values.bio,
      availability: values.availability,
    }
  }
  return { ...common, phone: values.phone, department: values.department }
}

export const ProfilePage = () => {
  const profileQuery = useProfile()
  const updateProfile = useUpdateProfile()
  const { updateUser } = useAuth()
  const [values, setValues] = useState<ProfileFormValues>(emptyValues)
  const [errors, setErrors] = useState<ProfileFieldErrors>({})
  const [success, setSuccess] = useState('')
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    if (profileQuery.data) setValues(valuesFromProfile(profileQuery.data))
  }, [profileQuery.data])

  const changeField = (field: keyof ProfileFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setSuccess('')
    setSaveError('')
  }

  const cancelChanges = () => {
    if (profileQuery.data) setValues(valuesFromProfile(profileQuery.data))
    setErrors({})
    setSuccess('')
    setSaveError('')
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    setSuccess('')
    setSaveError('')
    if (Object.keys(nextErrors).length > 0 || !profileQuery.data) return

    void updateProfile
      .mutateAsync(updateForProfile(profileQuery.data, values))
      .then((profile) => {
        const fullName = `${profile.first_name} ${profile.last_name}`.trim()
        updateUser({ fullName: fullName || profile.email })
        setSuccess('Vos informations ont été enregistrées.')
      })
      .catch((error: unknown) => {
        setSaveError(error instanceof Error ? error.message : 'La mise à jour a échoué. Réessayez.')
      })
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <h1 className="mb-5 text-2xl font-bold text-text">Mon profil</h1>
        {profileQuery.isLoading && (
          <div className="space-y-4" aria-label="Chargement du profil">
            <Skeleton className="h-24" />
            <Skeleton className="h-72" />
          </div>
        )}
        {profileQuery.isError && (
          <WidgetError
            message={profileQuery.error.message}
            onRetry={() => void profileQuery.refetch()}
          />
        )}
        {profileQuery.data && (
          <>
            <ProfileHeader profile={profileQuery.data} />
            {saveError && (
              <p className="mb-4 text-sm text-brand-rose" role="alert" aria-live="assertive">
                {saveError}
              </p>
            )}
            {success && (
              <p className="mb-4 text-sm text-brand-teal" role="status" aria-live="polite">
                {success}
              </p>
            )}
            <ProfileForm
              profile={profileQuery.data}
              values={values}
              errors={errors}
              saving={updateProfile.isPending}
              onChange={changeField}
              onSubmit={submit}
              onCancel={cancelChanges}
            >
              {profileQuery.data.role === 'patient' && (
                <PatientProfileFields
                  profile={profileQuery.data}
                  values={values}
                  errors={errors}
                  onChange={changeField}
                />
              )}
              {profileQuery.data.role === 'doctor' && (
                <DoctorProfileFields
                  profile={profileQuery.data}
                  values={values}
                  errors={errors}
                  onChange={changeField}
                />
              )}
              {profileQuery.data.role === 'admin' && (
                <AdminProfileFields
                  profile={profileQuery.data}
                  values={values}
                  errors={errors}
                  onChange={changeField}
                />
              )}
            </ProfileForm>
          </>
        )}
      </div>
    </AppShell>
  )
}
