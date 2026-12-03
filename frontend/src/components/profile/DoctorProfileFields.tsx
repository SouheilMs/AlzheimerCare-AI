import type { DoctorProfileData } from '../../types'
import { Card, Field } from '../ui'
import type { ProfileFieldsProps } from './profileFormTypes'

export const DoctorProfileFields = ({
  profile,
  values,
  errors,
  onChange,
}: ProfileFieldsProps & { profile: DoctorProfileData }) => (
  <Card title="Informations professionnelles">
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        id="doctor-specialty"
        label="Spécialité"
        value={values.specialty}
        maxLength={120}
        error={errors.specialty}
        onChange={(value) => onChange('specialty', value)}
      />
      <Field id="doctor-license" label="Numéro de licence" value={profile.license_number} readOnly />
      <Field
        id="doctor-phone"
        label="Téléphone"
        type="tel"
        value={values.phone}
        maxLength={32}
        error={errors.phone}
        onChange={(value) => onChange('phone', value)}
      />
      <Field
        id="doctor-availability"
        label="Disponibilités"
        value={values.availability}
        maxLength={500}
        error={errors.availability}
        onChange={(value) => onChange('availability', value)}
        placeholder="Ex. lundi au vendredi, 9 h à 17 h"
      />
      <Field
        id="doctor-bio"
        label="Présentation"
        value={values.bio}
        maxLength={2000}
        error={errors.bio}
        onChange={(value) => onChange('bio', value)}
        multiline
      />
    </div>
  </Card>
)
