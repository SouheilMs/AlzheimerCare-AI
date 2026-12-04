import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { chartColors } from '../../styles/tokens'
import { delayStyle } from '../doctor/mri/motion'
import '../doctor/mri/mri.css'
import { Card, EmptyState } from '../ui'

const List = ({ items, empty }: { items: string[]; empty: string }) =>
  items.length ? (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={index} style={delayStyle(index * 80)} className="mri-fade-up rounded-xl bg-surface-soft p-3 text-base text-text">
          {item}
        </li>
      ))}
    </ul>
  ) : (
    <EmptyState title={empty} description="Rien à signaler pour le moment." />
  )

export const DoctorOverview = ({ data }: { data: any }) => {
  if (!data) return null
  return (
    <div className="mb-4 grid gap-4 xl:grid-cols-2">
      <Card title="📊 Scores aux jeux de vos patients">
        <p className="mb-3 text-sm text-text-muted">Score moyen par semaine sur les 30 derniers jours. Ce n’est pas un diagnostic.</p>
        {data.gameWeekly?.length ? (
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={data.gameWeekly}>
                <XAxis dataKey="week" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="score" name="Score moyen" fill={chartColors.memory} radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyState title="Aucune partie" description="Les résultats apparaîtront après les premiers jeux." />
        )}
      </Card>
      <Card title="⏰ Rappels : rendez-vous des 7 prochains jours">
        <List empty="Aucun rendez-vous" items={(data.reminders ?? []).map((r: any) => `📅 ${r.name} : ${r.when}`)} />
      </Card>
      <Card title="💤 Patients sans jeu depuis 7 jours">
        <List empty="Tous les patients ont joué" items={(data.inactivePatients ?? []).map((p: any) => `👤 ${p.name}`)} />
      </Card>
      <Card title="🔔 Notifications">
        <List empty="Aucune notification" items={(data.notifications ?? []).map((n: string) => `🔔 ${n}`)} />
      </Card>
    </div>
  )
}