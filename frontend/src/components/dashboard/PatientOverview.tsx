import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useGameProgress } from '../../hooks/useGameProgress'
import { chartColors } from '../../styles/tokens'
import type { GameType, Trend } from '../../types'
import { delayStyle } from '../doctor/mri/motion'
import '../doctor/mri/mri.css'
import { Card, EmptyState, ProgressBar, Skeleton, WidgetError } from '../ui'

const games: Record<GameType, { name: string; icon: string }> = {
  memory_pairs: { name: 'Paires de cartes', icon: '🃏' },
  sequence_recall: { name: 'Rappel de séquence', icon: '🎨' },
  word_recall: { name: 'Rappel de mots', icon: '💬' },
  sudoku: { name: 'Sudoku', icon: '🔢' },
  personal_questionnaire: { name: 'Questionnaire', icon: '🏡' },
}
const trends: Record<Trend, string> = {
  improving: '📈 En progrès',
  stable: '➡️ Régulier',
  declining: '💪 Continuez à votre rythme',
}

export const PatientOverview = () => {
  const query = useGameProgress()
  if (query.isLoading) return <Skeleton className="mb-4 h-72 w-full" />
  if (query.isError) return <WidgetError message={query.error.message} onRetry={() => void query.refetch()} />

  const all = query.data?.games ?? []
  const played = all.filter((game) => game.sessions > 0)
  const scored = played.filter((game) => game.game_type !== 'personal_questionnaire')
  const total = played.reduce((sum, game) => sum + game.sessions, 0)
  const scoredTotal = scored.reduce((sum, game) => sum + game.sessions, 0)
  const average = scoredTotal
    ? Math.round(scored.reduce((sum, game) => sum + (game.average_score ?? 0) * game.sessions, 0) / scoredTotal)
    : null
  const best = scored.length ? Math.max(...scored.map((game) => game.best_score ?? 0)) : null

  const weeks = new Map<string, { sum: number; count: number }>()
  scored.forEach((game) =>
    game.weekly.forEach((point) => {
      const week = weeks.get(point.week_start) ?? { sum: 0, count: 0 }
      weeks.set(point.week_start, {
        sum: week.sum + point.average_score * point.sessions,
        count: week.count + point.sessions,
      })
    }),
  )
  const chart = [...weeks.entries()].sort().map(([date, week]) => ({
    semaine: date.slice(5).split('-').reverse().join('/'),
    score: Math.round(week.sum / week.count),
  }))

  const stats = [
    { icon: '🎮', label: 'Parties jouées', value: total, color: 'bg-sky-100' },
    { icon: '⭐', label: 'Score moyen', value: average === null ? '—' : `${average} / 100`, color: 'bg-amber-100' },
    { icon: '🏆', label: 'Meilleur score', value: best === null ? '—' : `${best} / 100`, color: 'bg-violet-100' },
    { icon: '🧩', label: 'Jeux essayés', value: `${played.length} / 5`, color: 'bg-teal-100' },
  ]

  return (
    <div className="mb-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => (
          <div key={stat.label} style={delayStyle(index * 100)}
            className={`mri-fade-up rounded-3xl p-5 text-center shadow-soft ${stat.color}`}>
            <span aria-hidden="true" className="block text-5xl">{stat.icon}</span>
            <p className="mt-2 text-3xl font-bold text-text">{stat.value}</p>
            <p className="text-lg text-text">{stat.label}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="📊 Mes scores par semaine">
          <p className="mb-3 text-base text-text-muted">Plus la barre est haute, plus le score moyen est élevé (90 derniers jours).</p>
          {chart.length ? (
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={chart}>
                  <XAxis dataKey="semaine" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="score" name="Score moyen" fill={chartColors.memory} radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="Pas encore de score" description="Jouez une partie pour voir votre graphique." />
          )}
        </Card>
        <Card title="🧠 Mes jeux">
          {scored.length ? (
            <ul className="space-y-4">
              {scored.map((game) => (
                <li key={game.game_type}>
                  <p className="text-lg font-semibold text-text">
                    {games[game.game_type].icon} {games[game.game_type].name} : {Math.round(game.average_score ?? 0)} / 100
                  </p>
                  <ProgressBar value={game.average_score ?? 0} className="my-1 h-4" />
                  <p className="text-base text-text-muted">{trends[game.trend]}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Aucun jeu noté" description="Vos jeux apparaîtront ici." />
          )}
        </Card>
      </div>
    </div>
  )
}