import { Activity, CalendarCheck, FileClock, Stethoscope, UsersRound, Sparkles, AlertCircle, TrendingUp, ChevronRight } from 'lucide-react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'
import { AppShell } from '../../components/layout/AppShell'
import { Badge, Card, EmptyState, Skeleton, WidgetError, Button } from '../../components/ui'
import { Avatar } from '../../components/ui/Avatar'
import { PageHero } from '../../components/ui/PageHero'
import { delayStyle, useCountUp } from '../../components/doctor/mri/motion'
import '../../components/doctor/mri/mri.css'
import { useAuth } from '../../contexts/AuthContext'
import { useDoctorDashboard } from '../../hooks/useDoctorDashboard'
import { formatDate } from '../../lib/format'

const riskTone = { low: 'teal', moderate: 'amber', high: 'rose' } as const
const riskWord = { low: 'Faible', moderate: 'Modéré', high: 'Élevé' } as const
const statIcons = [UsersRound, CalendarCheck, Activity, FileClock]

const statGradients = [
  'bg-gradient-to-br from-blue-50 to-blue-100/50',
  'bg-gradient-to-br from-teal-50 to-teal-100/50',
  'bg-gradient-to-br from-amber-50 to-orange-100/50',
  'bg-gradient-to-br from-purple-50 to-purple-100/50',
]
const statColors = ['#2563eb', '#0d9488', '#d97706', '#7c3aed']

const StatCard = ({ icon: Icon, label, value, change, index }: { icon: any; label: string; value: number; change?: string; index: number }) => {
  const counted = useCountUp(value, 900)
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-white/50 p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${statGradients[index % 4]} animate-in fade-in slide-in-from-bottom-4`}
      style={delayStyle(index * 100)}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-600">{label}</p>
          <p className="mt-1 text-3xl font-extrabold text-slate-800 tabular-nums">{Math.round(counted)}</p>
          {change && <p className="mt-1 text-xs font-medium text-teal-600">{change}</p>}
        </div>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm transition-transform duration-300 group-hover:scale-110" style={{ color: statColors[index % 4] }}>
          <Icon size={24} />
        </span>
      </div>
    </div>
  )
}

export const DoctorDashboard = () => {
  const { user } = useAuth()
  const { data, isLoading, isError, error, refetch } = useDoctorDashboard() as any

  return (
    <AppShell>
      {/* Header avec Illustration (Maquette) */}
      <div className="relative mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-blue-50/50 to-teal-50/30 p-6 overflow-hidden border border-slate-100 animate-in fade-in duration-500">
        <div className="relative z-10">
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Bonjour Dr. {user?.fullName?.split(' ').pop() ?? ''}</h1>
          <p className="mt-1 text-slate-500">Voici un aperçu de vos patients et des actions à suivre aujourd'hui.</p>
        </div>
        <div className="relative z-10 hidden md:flex items-center gap-4">
          <div className="bg-white/80 backdrop-blur-sm px-5 py-3 rounded-2xl border border-white shadow-sm">
            <p className="text-sm text-blue-900 italic max-w-[220px]">« Une meilleure compréhension aujourd'hui, pour des lendemains plus sereins. »</p>
          </div>
          {/* Illustration décorative (Remplacer par une vraie image si besoin) */}
          <div className="h-20 w-20 bg-blue-100 rounded-full flex items-center justify-center text-blue-500 animate-pulse">
            <Stethoscope size={40} />
          </div>
        </div>
      </div>

      {isError && <WidgetError message={error.message} onRetry={() => void refetch()} />}

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {isLoading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-2xl" />)}
        {!isLoading && data?.metrics.map((metric: any, index: number) => (
          <StatCard key={metric.id} icon={statIcons[index % 4]} label={metric.label} value={metric.value} change={metric.change} index={index} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-3">
        
        {/* Section Analyse Deep Learning */}
        <div className="2xl:col-span-3 rounded-3xl border bg-white p-6 shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-blue-100 p-2 rounded-xl text-blue-600"><Activity size={24} /></div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">Analyse Deep Learning</h2>
              <p className="text-sm text-slate-500">Analyse automatique d'une IRM cérébrale pour prédire le risque d'évolution.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-slate-900 p-4 flex flex-col items-center justify-center relative overflow-hidden h-64">
               <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-500 via-slate-900 to-slate-900"></div>
               <div className="w-32 h-32 rounded-full border-4 border-blue-500/30 flex items-center justify-center z-10">
                 <div className="w-24 h-24 bg-blue-500/20 rounded-full animate-pulse flex items-center justify-center">
                   <span className="text-blue-400 font-bold text-xl">68%</span>
                 </div>
               </div>
            </div>
            <div className="flex flex-col justify-center items-center bg-slate-50 rounded-2xl p-6">
              <p className="text-sm font-semibold text-slate-500 mb-4">Risque d'évolution</p>
              <div className="relative w-40 h-40 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#e2e8f0" strokeWidth="12" />
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#ef4444" strokeWidth="12" strokeLinecap="round" strokeDasharray="326" strokeDashoffset="104" />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-4xl font-extrabold text-slate-800">68%</span>
                </div>
              </div>
            </div>
            <div className="bg-slate-50 rounded-2xl p-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-slate-700 mb-4">Confiance du modèle</p>
              <div className="flex items-end gap-3 mb-6">
                <span className="text-4xl font-extrabold text-slate-800">86%</span>
                <div className="h-3 w-full bg-slate-200 rounded-full mb-2 overflow-hidden">
                  <div className="h-full bg-teal-500 rounded-full animate-in slide-in-from-left duration-1000" style={{ width: '86%' }}></div>
                </div>
              </div>
              <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2">
                <Activity size={16} className="mr-2" /> Lancer une analyse IRM
              </Button>
            </div>
          </div>
        </div>

        {/* Patients nécessitant une attention */}
        <Card className="2xl:col-span-2 rounded-3xl border-none shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <AlertCircle size={18} className="text-rose-500" /> Patients nécessitant une attention
            </h2>
          </div>
          
          {!isLoading && data && data.patientsNeedingAttention.length === 0 && (
            <div className="rounded-2xl border border-dashed bg-slate-50/50 p-10 text-center">
              <p className="font-semibold text-slate-700">Aucun patient prioritaire</p>
              <p className="text-sm text-slate-500 mt-1">Tous les patients sont actuellement stables.</p>
            </div>
          )}
          {!isLoading && data && data.patientsNeedingAttention.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs font-semibold text-slate-400">
                    <th className="pb-3 px-2">Patient</th>
                    <th className="pb-3 px-2">Risque actuel</th>
                    <th className="pb-3 px-2">Dernière consultation</th>
                    <th className="pb-3 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.patientsNeedingAttention.map((patient: any, i: number) => (
                    <tr key={patient.id} className="group border-b border-slate-50 transition-colors hover:bg-slate-50/80">
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-3">
                          <Avatar name={patient.fullName} size={32} />
                          <span className="font-semibold text-slate-700">{patient.fullName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <Badge tone={riskTone[patient.riskState as keyof typeof riskTone]}>
                          {riskWord[patient.riskState as keyof typeof riskWord] ?? patient.riskState}
                        </Badge>
                      </td>
                      <td className="py-3 px-2 text-slate-500">{formatDate(patient.lastConsultationDate)}</td>
                      <td className="py-3 px-2 text-right">
                        <Button variant="secondary" className="text-xs px-3 py-1.5 rounded-lg border-blue-100 text-blue-600 hover:bg-blue-50 transition-colors">Voir le dossier</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Consultation du jour */}
        <Card className="rounded-3xl border-none shadow-sm bg-blue-50/30 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-400">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <CalendarCheck size={18} className="text-blue-500" /> Consultation du jour
            </h2>
          </div>
          {!isLoading && data && data.consultations.length === 0 && (
             <div className="rounded-2xl border border-dashed border-blue-200 bg-white/50 p-8 text-center">
               <p className="font-semibold text-slate-700">Aucune consultation</p>
               <p className="text-sm text-slate-500 mt-1">Rien de prévu aujourd'hui.</p>
             </div>
          )}
          {!isLoading && data && data.consultations.length > 0 && (
            <div className="space-y-4">
              {data.consultations.map((consultation: any, i: number) => (
                <div key={consultation.id} className="bg-white p-4 rounded-2xl shadow-sm border border-blue-50/50 transition-transform hover:scale-[1.02]">
                  <div className="flex items-center gap-3 mb-4">
                    <Avatar name={consultation.patientName} size={40} />
                    <div>
                      <p className="font-bold text-slate-800">{consultation.patientName}</p>
                      <p className="text-xs text-slate-500">Consultation de suivi</p>
                    </div>
                    <div className="ml-auto text-right">
                      <p className="text-sm font-bold text-slate-700">{consultation.startTime}</p>
                    </div>
                  </div>
                  <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2 shadow-sm transition-all">
                    Démarrer la visioconsultation
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Graphique d'évolution */}
        <Card className="2xl:col-span-2 rounded-3xl border-none shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <TrendingUp size={18} className="text-purple-500" /> Évolution des scores cognitifs
            </h2>
          </div>
          
          {!isLoading && data && data.scoreEvolution.length === 0 && (
            <div className="rounded-2xl border border-dashed bg-slate-50/50 p-10 text-center">
               <p className="font-semibold text-slate-700">Aucune évolution disponible</p>
               <p className="text-sm text-slate-500 mt-1">Les scores de vos patients apparaîtront ici.</p>
            </div>
          )}
          {!isLoading && data && data.scoreEvolution.length > 0 && (
            <div className="h-64 w-full">
              <ResponsiveContainer>
                <LineChart data={data.scoreEvolution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <YAxis domain={[40, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                  <Line type="monotone" dataKey="memory" name="Mémoire" stroke="#3b82f6" strokeWidth={3} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="attention" name="Attention" stroke="#10b981" strokeWidth={3} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="regularity" name="Régularité" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Résumé Agent IA */}
        <Card className="rounded-3xl border-none shadow-sm bg-gradient-to-b from-white to-purple-50/30 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-600">
           <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Sparkles size={18} className="text-purple-500" /> Résumé proposé par l'agent
            </h2>
          </div>
          <div className="text-sm text-slate-600 space-y-3 leading-relaxed">
            <p>L'analyse des données récentes montre une baisse significative des performances en mémoire épisodique.</p>
          </div>
          <div className="flex gap-2 mt-6">
            <Button className="flex-1 bg-blue-600 text-white rounded-xl">Valider le rapport</Button>
            <Button variant="secondary" className="flex-1 rounded-xl text-blue-600 border-blue-100">Modifier</Button>
          </div>
        </Card>

      </div>
    </AppShell>
  )
}