import { Badge, Card, EmptyState, Skeleton, WidgetError } from '../ui'
import { usePatientGameProgress } from '../../hooks/usePatientGameProgress'

const trendLabels = {
  improving: 'En progression',
  stable: 'Stable',
  declining: 'Reprenez à votre rythme',
} as const
const gameLabels = {
  memory_pairs: 'Paires de cartes',
  sequence_recall: 'Rappel de séquence',
  word_recall: 'Rappel de mots',
} as const

export const GameProgressPanel = ({ patientId }: { patientId: string | number }) => {
  const query = usePatientGameProgress(patientId)
  const totalSessions = query.data?.games.reduce((total, game) => total + game.sessions, 0) ?? 0

  return (
    <Card title="Jeux cognitifs">
      <p className="mb-4 text-sm text-text-muted">
        Données de suivi, non diagnostiques. Chaque score est un indicateur de suivi, à interpréter par le médecin.
      </p>
      {query.isLoading && <Skeleton className="h-28 w-full" />}
      {query.isError && <WidgetError message={query.error.message} onRetry={() => void query.refetch()} />}
      {query.data && totalSessions === 0 && (
        <EmptyState title="Aucune partie enregistrée" description="Les données de suivi apparaîtront ici." />
      )}
      {query.data && totalSessions > 0 && (
        <ul className="space-y-3">
          {query.data.games
            .filter((game) => game.sessions > 0)
            .map((game) => (
              <li key={game.game_type} className="flex items-center justify-between gap-3 rounded-xl bg-surface-soft p-3">
                <div>
                  <p className="text-sm font-semibold text-text">{gameLabels[game.game_type]}</p>
                  <p className="text-xs text-text-muted">
                    {game.sessions} partie{game.sessions === 1 ? '' : 's'} • meilleur score{' '}
                    {game.best_score ?? '—'} / 100 • moyenne {game.average_score ?? '—'} / 100
                  </p>
                </div>
                <Badge tone={game.trend === 'improving' ? 'teal' : 'amber'}>
                  {trendLabels[game.trend]}
                </Badge>
              </li>
            ))}
        </ul>
      )}
    </Card>
  )
}
