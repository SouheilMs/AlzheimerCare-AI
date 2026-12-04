import { Brain, CalendarClock, ClipboardList, Gamepad2, TrendingUp } from 'lucide-react'
import { AppShell } from '../../components/layout/AppShell'
import { Badge, Button, Card, EmptyState, Skeleton, WidgetError } from '../../components/ui'
import { PageHero } from '../../components/ui/PageHero'
import { usePatientDashboard } from '../../hooks/usePatientDashboard'
import { useGameProgress } from '../../hooks/useGameProgress'
import type { GameType } from '../../types'
import { useAuth } from '../../contexts/AuthContext'
import { formatDate } from '../../lib/format'
import { Link } from 'react-router-dom'
import '../../components/doctor/mri/mri.css'
import { PatientOverview } from '../../components/dashboard/PatientOverview'

export const PatientDashboard = () => {
  const { user } = useAuth()
  const { data, isLoading, isError, error, refetch } = usePatientDashboard()
  const gameProgress = useGameProgress()
  const gameNames: Record<GameType, string> = {
    memory_pairs: 'Paires de cartes',
    sequence_recall: 'Rappel de séquence',
    word_recall: 'Rappel de mots',
    sudoku: 'Sudoku',
    personal_questionnaire: 'Questionnaire d’orientation personnelle',
  }
  const difficultyNames = { easy: 'Facile', medium: 'Moyen', hard: 'Difficile' } as const

  return (
    <AppShell>
      <PageHero
        icon={Brain}
        title={`Bonjour ${user?.fullName.split(' ')[0]}`}
        subtitle="Ravi de vous revoir ! Continuons ensemble sur ce beau chemin."
      />

      {isError && <WidgetError message={error.message} onRetry={() => void refetch()} />}

            <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link
          to="/patient/games"
          className="mri-fade-up flex items-center gap-4 rounded-2xl p-6 text-white shadow-soft transition hover:-translate-y-1"
          style={{ background: 'linear-gradient(135deg, #0d9488, #14b8a6)' }}
        >
          <Gamepad2 size={40} />
          <span>
            <span className="block text-2xl font-bold">Jouer maintenant</span>
            <span className="block text-base">Stimulez votre mémoire</span>
          </span>
        </Link>
        <Link
          to="/patient/progress"
          className="mri-fade-up flex items-center gap-4 rounded-2xl border bg-surface p-6 shadow-soft transition hover:-translate-y-1"
        >
          <TrendingUp size={40} className="text-brand-blue" />
          <span>
            <span className="block text-2xl font-bold text-text">Voir mon évolution</span>
            <span className="block text-base text-text-muted">Suivez vos progrès</span>
          </span>
        </Link>
      </div>

      <PatientOverview />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="🎮 Mes jeux cognitifs" data-testid="patient-games">
          {gameProgress.isLoading && <Skeleton className="h-36 w-full" />}
          <ul className="space-y-3">
            {gameProgress.data?.games.map((game) => (
              <li key={game.game_type} className="rounded-xl bg-surface-soft p-3">
                <p className="text-base font-semibold text-text">{gameNames[game.game_type]}</p>
                <p className="text-sm text-text-muted">
                  {game.sessions} partie{game.sessions > 1 ? 's' : ''} •{' '}
                  {difficultyNames[gameProgress.data?.suggested_difficulty[game.game_type] ?? 'easy']}
                </p>
              </li>
            ))}
          </ul>
          <Link className="mt-4 inline-block text-base font-semibold text-brand-blue" to="/patient/games">
            Découvrir les jeux
          </Link>
        </Card>

        <Card title="📅 Mon prochain rendez-vous" data-testid="patient-appointments">
          {isLoading && <Skeleton className="h-28 w-full" />}
          {data && data.appointments.length > 0 && (
            <article className="space-y-3 rounded-xl bg-surface-soft p-4">
              <p className="break-words text-lg font-semibold text-text">{data.appointments[0].clinician}</p>
              <p className="text-base text-text-muted">
                {formatDate(data.appointments[0].date)} à {data.appointments[0].startTime}
              </p>
              <Badge tone="blue">{data.appointments[0].mode === 'video' ? 'Visioconférence' : 'En cabinet'}</Badge>
            </article>
          )}
          {data && data.appointments.length === 0 && (
            <EmptyState title="Aucun rendez-vous" description="Vous êtes à jour pour le moment." />
          )}
        </Card>

        <Card title="🔔 Mes notifications" data-testid="patient-notifications">
          {isLoading && <Skeleton className="h-28 w-full" />}
          {data && data.notifications.length > 0 && (
            <ul className="space-y-3">
              {data.notifications.map((notification, index) => (
                <li key={index} className="rounded-xl bg-surface-soft p-3 text-base text-text">
                  {String(notification)}
                </li>
              ))}
            </ul>
          )}
          {data && data.notifications.length === 0 && (
            <EmptyState title="Aucune notification" description="Rien de nouveau." />
          )}
        </Card>
      </div>
    </AppShell>
  )
}