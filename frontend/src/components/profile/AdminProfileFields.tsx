import type { AdminProfileData } from '../../types'
import { Card, Field } from '../ui'
import type { ProfileFieldsProps } from './profileFormTypes'

export const AdminProfileFields = ({
  values,
  errors,
  onChange,
}: ProfileFieldsProps & { profile: AdminProfileData }) => (
  <Card title="Coordonnées professionnelles">
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        id="admin-phone"
        label="Téléphone"
        type="tel"
        value={values.phone}
        maxLength={32}
        error={errors.phone}
        onChange={(value) => onChange('phone', value)}
      />
      <Field
        id="admin-department"
        label="Service"
        value={values.department}
        maxLength={120}
        error={errors.department}
        onChange={(value) => onChange('department', value)}
      />
    </div>
  </Card>
)
