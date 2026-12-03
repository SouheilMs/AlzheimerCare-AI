import { useEffect, useState } from 'react'
import type { ReferenceProfile } from '../../types'
import { useReferenceProfile, useUpdateReferenceProfile } from '../../hooks/useQuestionnaire'
import { Button, EmptyState, Skeleton, WidgetError } from '../ui'

type ProfileField = Exclude<keyof ReferenceProfile, 'updated_at'>
const fields: Array<{ key: ProfileField; label: string; type?: 'date' | 'number' | 'text' }> = [
  { key: 'first_name', label: 'Prénom' },
  { key: 'last_name', label: 'Nom de famille' },
  { key: 'age', label: 'Âge', type: 'number' },
  { key: 'birth_date', label: 'Date de naissance', type: 'date' },
  { key: 'birth_city', label: 'Ville de naissance' },
  { key: 'marital_status', label: 'Situation familiale (Oui ou Non)' },
  { key: 'spouse_name', label: 'Prénom du conjoint ou de la conjointe' },
  { key: 'children_count', label: 'Nombre d’enfants', type: 'number' },
  { key: 'children_names', label: 'Prénoms des enfants (séparés par des virgules)' },
  { key: 'grandchildren_count', label: 'Nombre de petits-enfants', type: 'number' },
  { key: 'sibling_name', label: 'Prénom d’un frère ou d’une sœur' },
  { key: 'current_city', label: 'Ville actuelle' },
  { key: 'housing_type', label: 'Type de logement' },
  { key: 'country', label: 'Pays' },
  { key: 'former_occupation', label: 'Ancien métier' },
  { key: 'notable_school', label: 'École ou ville marquante' },
  { key: 'favorite_dish', label: 'Plat préféré' },
  { key: 'favorite_hobby', label: 'Loisir préféré' },
]

const emptyValues = (): Omit<ReferenceProfile, 'updated_at'> =>
  Object.fromEntries(fields.map(({ key }) => [key, ''])) as Omit<ReferenceProfile, 'updated_at'>

export const ReferenceProfileForm = ({ patientId }: { patientId: number }) => {
  const query = useReferenceProfile(patientId)
  const update = useUpdateReferenceProfile(patientId)
  const [values, setValues] = useState<Omit<ReferenceProfile, 'updated_at'>>(emptyValues)

  useEffect(() => {
    if (query.data) {
      const { updated_at: _updatedAt, ...profile } = query.data
      setValues(profile)
    }
  }, [query.data])

  if (query.isLoading) return <Skeleton className="h-80 w-full" />
  if (query.isError) return <WidgetError message={query.error.message} onRetry={() => void query.refetch()} />
  const isEmpty = !fields.some(({ key }) => values[key].trim())

  return (
    <div className="space-y-5">
      <p className="text-base leading-relaxed text-text-muted">
        Ces informations servent uniquement à proposer des questions personnalisées et à suivre les activités.
        Elles sont chiffrées et accessibles à vous et à votre médecin assigné.
      </p>
      {isEmpty && (
        <EmptyState
          title="Votre profil de référence est vide"
          description="Vous pouvez le compléter maintenant. Les questions personnelles apparaîtront ensuite dans l’activité."
        />
      )}
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault()
          update.mutate(values)
        }}
      >
        {fields.map(({ key, label, type = 'text' }) => (
          <label key={key} className="text-base font-medium text-text">
            {label}
            <input
              type={type}
              value={values[key]}
              onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))}
              className="mt-1 min-h-12 w-full rounded-lg border border-border bg-surface px-3 text-lg"
            />
          </label>
        ))}
        <div className="sm:col-span-2">
          <Button type="submit" className="min-h-12" disabled={update.isPending}>
            {update.isPending ? 'Enregistrement…' : 'Enregistrer le profil'}
          </Button>
          {update.isError && <WidgetError message={update.error.message} onRetry={() => update.mutate(values)} />}
          {update.isSuccess && <p className="mt-3 text-base text-brand-teal" role="status">Votre profil est enregistré.</p>}
        </div>
      </form>
    </div>
  )
}
