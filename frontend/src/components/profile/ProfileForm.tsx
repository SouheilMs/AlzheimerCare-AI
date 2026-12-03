import type { FormEvent, ReactNode } from 'react'
import type { ProfileData } from '../../types'
import { Button, Card, Field } from '../ui'
import type { ProfileFieldErrors, ProfileFormValues } from './profileFormTypes'

interface ProfileFormProps {
  profile: ProfileData
  values: ProfileFormValues
  errors: ProfileFieldErrors
  saving: boolean
  onChange: (field: keyof ProfileFormValues, value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onCancel: () => void
  children: ReactNode
}

export const ProfileForm = ({
  profile,
  values,
  errors,
  saving,
  onChange,
  onSubmit,
  onCancel,
  children,
}: ProfileFormProps) => (
  <form onSubmit={onSubmit} noValidate>
    <Card title="Informations personnelles" className="mb-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="profile-first-name"
          label="Prénom"
          value={values.first_name}
          maxLength={150}
          error={errors.first_name}
          onChange={(value) => onChange('first_name', value)}
        />
        <Field
          id="profile-last-name"
          label="Nom"
          value={values.last_name}
          maxLength={150}
          error={errors.last_name}
          onChange={(value) => onChange('last_name', value)}
        />
        <Field
          id="profile-email"
          label="Adresse e-mail"
          type="email"
          value={profile.email}
          readOnly
        />
      </div>
    </Card>
    {children}
    <div className="mt-5 flex flex-wrap justify-end gap-3">
      <Button variant="secondary" disabled={saving} onClick={onCancel}>
        Annuler
      </Button>
      <Button type="submit" disabled={saving}>
        {saving ? 'Enregistrement…' : 'Enregistrer'}
      </Button>
    </div>
  </form>
)
