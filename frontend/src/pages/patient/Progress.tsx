import { useMemo, useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AppShell } from '../../components/layout/AppShell'
import { Badge, Card, EmptyState, Skeleton, WidgetError } from '../../components/ui'
import { PageHero } from '../../components/ui/PageHero'
import { useGameProgress } from '../../hooks/useGameProgress'
import { chartColors } from '../../styles/tokens'
import type { Difficulty, GameProgress, GameType, Trend, WeeklyPoint } from '../../types'

const gameLabels: Record<GameType, string> = {
  memory_pairs: 'Paires de cartes',
  sequence_recall: 'Rappel de séquence',
  word_recall: 'Rappel de mots',
  sudoku: 'Sudoku',
  personal_questionnaire: 'Questionnaire d’orientation personnelle',
}
const difficultyLabels: Record<Difficulty, string> = {
  easy: 'Facile',
  medium: 'Moyen',
  hard: 'Difficile',
}
const trendLabels: Record<Trend, string> = {
  improving: 'En progression',
  stable: 'Stable',
  declining: 'Reprenez à votre rythme',
}
const lineColors: Record<GameType, string> = {
  memory_pairs: chartColors.memory,
  sequence_recall: chartColors.attention,
  word_recall: chartColors.regularity,
  sudoku: chartColors.memory,
  personal_questionnaire: chartColors.attention,
}

export const Progress = () => {
  const [gameType, setGameType] = useState<GameType | 'all'>('all')
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all')
  const [periodDays, setPeriodDays] = useState(90)
  const query = useGameProgress(gameType === 'all' ? undefined : gameType, periodDays)

  const selectedGames = useMemo(() => {
    const games = query.data?.games ?? []
    return games.map((game): GameProgress => {
      if (difficulty === 'all') return game
      const selected = game.difficulties.find((item) => item.difficulty === difficulty)
      return {
        ...game,
        sessions: selected?.sessions ?? 0,
        best_score: selected?.best_score ?? null,
        average_score: selected?.average_score ?? null,
        last_session: selected?.last_session ?? null,
        weekly: selected?.weekly ?? [],
        trend: selected?.trend ?? 'stable',
        category_summary: game.category_summary ?? {},
      }
    })
  }, [difficulty, query.data])

  const totals = selectedGames.reduce(
    (summary, game) => ({
      sessions: summary.sessions + game.sessions,
      best: game.best_score === null ? summary.best : Math.max(summary.best ?? 0, game.best_score),
      weightedScore: summary.weightedScore + (game.average_score ?? 0) * game.sessions,
    }),
    { sessions: 0, best: null as number | null, weightedScore: 0 },
  )
  const average = totals.sessions > 0 ? Math.round((totals.weightedScore / totals.sessions) * 100) / 100 : null
  const trends = selectedGames.filter((game) => game.sessions > 0).map((game) => game.trend)
  const overallTrend: Trend | null =
    trends.length > 0 && trends.every((trend) => trend === trends[0]) ? trends[0] : null

  const chartData = useMemo(() => {
    const weeks = new Map<string, Record<string, string | number>>()
    selectedGames.forEach((game) => {
      game.weekly.forEach((point: WeeklyPoint) => {
        const row = weeks.get(point.week_start) ?? { week_start: point.week_start }
        row[game.game_type] = point.average_score
        weeks.set(point.week_start, row)
      })
    })
    return [...weeks.values()].sort((first, second) =>
      String(first.week_start).localeCompare(String(second.week_start)),
    )
  }, [selectedGames])

  const hasSessions = totals.sessions > 0

  return (
    <AppShell>
      <PageHero
        icon={TrendingUp}
        title="Ma progression"
        subtitle="Retrouvez vos activités et votre régularité au fil des semaines."
      />

      {query.isError && <WidgetError message={query.error.message} onRetry={() => void query.refetch()} />}

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <label className="text-sm font-medium text-text">
          Jeu
          <select
            aria-label="Filtrer par jeu"
            value={gameType}
            onChange={(event) => setGameType(event.target.value as GameType | 'all')}
            className="mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-3"
          >
            <option value="all">Tous les jeux</option>
            {Object.entries(gameLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-text">
          Niveau
          <select
            aria-label="Filtrer par niveau"
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value as Difficulty | 'all')}
            className="mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-3"
          >
            <option value="all">Tous les niveaux</option>
            {Object.entries(difficultyLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-text">
          Période
          <select
            aria-label="Choisir la période"
            value={periodDays}
            onChange={(event) => setPeriodDays(Number(event.target.value))}
            className="mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-3"
          >
            {[30, 90, 180].map((days) => (
              <option key={days} value={days}>{days} jours</option>
            ))}
          </select>
        </label>
      </div>

      {query.isLoading ? (
        <>
          <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Chargement de la progression">
            {[1, 2, 3, 4].map((item) => <Skeleton key={item} className="h-28" />)}
          </div>
          <Skeleton className="h-80 w-full" />
        </>
      ) : hasSessions ? (
        <>
          <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card title="Meilleur score">
              <p className="text-2xl font-bold text-text">{totals.best ?? '—'}</p>
            </Card>
            <Card title="Score moyen">
              <p className="text-2xl font-bold text-text">{average ?? '—'}</p>
            </Card>
            <Card title="Parties réalisées">
              <p className="text-2xl font-bold text-text">{totals.sessions}</p>
            </Card>
            <Card title="Tendance">
              <Badge tone={overallTrend === 'improving' ? 'teal' : 'amber'}>
                {overallTrend ? trendLabels[overallTrend] : 'Selon le jeu'}
              </Badge>
            </Card>
          </div>
          <Card title="Évolution hebdomadaire">
            {chartData.length > 0 ? (
              <div className="h-80 w-full" aria-label="Graphique de progression hebdomadaire">
                <ResponsiveContainer>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="week_start" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    {selectedGames
                      .filter((game) => game.weekly.length > 0)
                      .map((game) => (
                        <Line
                          key={game.game_type}
                          type="monotone"
                          dataKey={game.game_type}
                          name={gameLabels[game.game_type]}
                          stroke={lineColors[game.game_type]}
                          strokeWidth={2.5}
                          connectNulls
                        />
                      ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="Aucune évolution disponible" description="Les moyennes hebdomadaires apparaîtront ici." />
            )}
          </Card>
        </>
      ) : (
        !query.isError && (
          <EmptyState
            title="Aucune partie enregistrée"
            description="Commencez une activité pour suivre votre progression au fil du temps."
          />
        )
      )}
    </AppShell>
  )
}
