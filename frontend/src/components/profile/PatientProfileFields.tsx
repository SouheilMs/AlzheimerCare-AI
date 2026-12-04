import type { PatientProfileData } from '../../types'
import { Card, Field } from '../ui'
import type { ProfileFieldsProps } from './profileFormTypes'

export const PatientProfileFields = ({
  profile,
  values,
  errors,
  onChange,
}: ProfileFieldsProps & { profile: PatientProfileData }) => (
  <Card title="Coordonnées et préférences">
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        id="patient-phone"
        label="Téléphone"
        type="tel"
        value={values.phone}
        maxLength={32}
        error={errors.phone}
        onChange={(value) => onChange('phone', value)}
      />
      <Field
        id="patient-address"
        label="Adresse"
        value={values.address}
        maxLength={255}
        error={errors.address}
        onChange={(value) => onChange('address', value)}
      />
      <Field
        id="patient-emergency-contact-name"
        label="Nom du contact à prévenir"
        value={values.emergency_contact_name}
        maxLength={150}
        error={errors.emergency_contact_name}
        onChange={(value) => onChange('emergency_contact_name', value)}
      />
      <Field
        id="patient-emergency-contact-phone"
        label="Téléphone du contact à prévenir"
        type="tel"
        value={values.emergency_contact_phone}
        maxLength={32}
        error={errors.emergency_contact_phone}
        onChange={(value) => onChange('emergency_contact_phone', value)}
      />
      <div>
        <label htmlFor="patient-language" className="block text-sm font-medium text-text">
          Langue préférée
        </label>
        <select
          id="patient-language"
          className="focus-ring mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text"
          value={values.preferred_language}
          onChange={(event) => onChange('preferred_language', event.target.value)}
        >
          <option value="fr">Français</option>
          <option value="en">English</option>
          <option value="ar">العربية</option>
        </select>
      </div>
      <Field id="patient-pseudonym" label="Identifiant de suivi" value={profile.pseudonym} readOnly />
      <div>
  <label htmlFor="patient-birth-date" className="block text-sm font-medium text-text">
    Date de naissance
  </label>
  <input
    id="patient-birth-date"
    type="date"
    max={new Date().toISOString().slice(0, 10)}
    className="focus-ring mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text"
    value={values.birth_date}
    onChange={(event) => onChange('birth_date', event.target.value)}
  />
  {errors.birth_date && <p className="mt-1 text-sm text-red-600">{errors.birth_date}</p>}
</div>
    </div>
    <p className="mt-4 text-sm text-text-muted">
      Ces informations facilitent votre accompagnement. Vous pouvez les modifier à tout moment.
    </p>
  </Card>
)
