import { Brain, CalendarClock, Users, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AppShell } from '../../components/layout/AppShell'
import { Badge, EmptyState, Skeleton, WidgetError } from '../../components/ui'
import { Avatar } from '../../components/ui/Avatar'
import { PageHero } from '../../components/ui/PageHero'
import { useDoctorPatients } from '../../hooks/useDoctorPatients'
import { formatDate } from '../../lib/format'
import '../../components/doctor/mri/mri.css'

export const riskTone = (score: number | null) =>
  score === null ? 'blue' : score >= 0.6 ? 'rose' : score >= 0.4 ? 'amber' : 'teal'

const riskWord = (score: number) => (score >= 0.6 ? 'Élevé' : score >= 0.4 ? 'Modéré' : 'Faible')

export const DoctorPatients = () => {
  const { data = [], isLoading, isError, error, refetch } = useDoctorPatients()

  return (
    <AppShell>
      <PageHero
        icon={Users}
        title="Mes patients"
        subtitle="Cliquez sur un patient pour consulter ses IRM."
        right={
          <Badge tone="blue" className="bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full text-sm font-bold shadow-sm">
            {data.length} patient{data.length > 1 ? 's' : ''}
          </Badge>
        }
      />

      {isError && <WidgetError message={error.message} onRetry={() => void refetch()} />}
      
      {isLoading && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-44 w-full rounded-3xl" />)}
        </div>
      )}

      {!isLoading && !isError && data.length === 0 && (
        <EmptyState title="Aucun patient" description="Les patients qui vous sont assignés apparaîtront ici." />
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {data.map((p, index) => (
          <Link
            key={p.id}
            to={`/doctor/patients/${p.id}`}
            className="group relative overflow-hidden rounded-3xl border border-slate-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg animate-in fade-in slide-in-from-bottom-4"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            {/* En-tête de la carte */}
                       {/* En-tête de la carte */}
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="ring-2 ring-blue-50 rounded-full shrink-0">
                  <Avatar name={p.email} size={48} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-800">{p.pseudonym}</p>
                  <p className="truncate text-xs text-slate-500">{p.email}</p>
                </div>
              </div>
              <div className="opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0">
                <ChevronRight className="text-blue-500" size={20} />
              </div>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap gap-2 mb-5">
              <Badge tone="blue" className="bg-blue-50 text-blue-700">
                <Brain size={12} className="mr-1 inline" />
                {p.scans_count} IRM
              </Badge>
              {p.pending_count > 0 && <Badge tone="amber">{p.pending_count} à analyser</Badge>}
              {p.last_risk_score !== null && (
                <Badge tone={riskTone(p.last_risk_score)}>
                  {riskWord(p.last_risk_score)} · {(p.last_risk_score * 100).toFixed(0)}%
                </Badge>
              )}
            </div>

            {/* Pied de la carte */}
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mt-auto pt-4 border-t border-slate-50">
              <CalendarClock size={14} />
              Dernier envoi : {p.last_upload ? formatDate(p.last_upload) : '—'}
            </div>
          </Link>
        ))}
      </div>
    </AppShell>
  )
}