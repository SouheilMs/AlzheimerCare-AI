import { Brain, Gamepad2 } from 'lucide-react'
import { useState } from 'react'
import { AppShell } from '../../components/layout/AppShell'
import { MemoryPairsGame, SequenceRecallGame, WordRecallGame } from '../../components/games'
import { Badge, Button, Card, Skeleton, WidgetError } from '../../components/ui'
import { PageHero } from '../../components/ui/PageHero'
import { useGameProgress } from '../../hooks/useGameProgress'
import { useGameSessions } from '../../hooks/useGameSessions'
import { useSubmitGameSession } from '../../hooks/useSubmitGameSession'
import type { Difficulty, GameResultPayload, GameSession, GameType } from '../../types'

const difficultyLabels: Record<Difficulty, string> = {
  easy: 'Facile',
  medium: 'Moyen',
  hard: 'Difficile',
}

const gameOptions: Array<{ type: GameType; title: string; description: string }> = [
  {
    type: 'memory_pairs',
    title: 'Paires de cartes',
    description: 'Retrouvez les cartes qui se ressemblent.',
  },
  {
    type: 'sequence_recall',
    title: 'Rappel de séquence',
    description: 'Observez une suite de couleurs, puis reproduisez-la.',
  },
  {
    type: 'word_recall',
    title: 'Rappel de mots',
    description: 'Mémorisez quelques mots et retrouvez-les ensuite.',
  },
]

export const Games = () => {
  const progressQuery = useGameProgress()
  const sessionsQuery = useGameSessions({ limit: 100 })
  const submitSession = useSubmitGameSession()
  const [difficultyByGame, setDifficultyByGame] = useState<Record<GameType, Difficulty>>({
    memory_pairs: 'easy',
    sequence_recall: 'easy',
    word_recall: 'easy',
  })
  const [activeGame, setActiveGame] = useState<GameType | null>(null)
  const [finishedSession, setFinishedSession] = useState<GameSession | null>(null)
  const [previousSession, setPreviousSession] = useState<GameSession | null>(null)
  const [pendingPayload, setPendingPayload] = useState<GameResultPayload | null>(null)

  const startGame = (gameType: GameType) => {
    setActiveGame(gameType)
    setFinishedSession(null)
    setPreviousSession(null)
    setPendingPayload(null)
    submitSession.reset()
  }

  const finishGame = (payload: GameResultPayload) => {
    const previous = sessionsQuery.data?.find(
      (session) => session.game_type === payload.game_type && session.difficulty === payload.difficulty,
    )
    setPreviousSession(previous ?? null)
    setPendingPayload(payload)
    submitSession.mutate(payload, {
      onSuccess: (session) => setFinishedSession(session),
    })
  }

  const exitGame = () => {
    setActiveGame(null)
    setFinishedSession(null)
    setPendingPayload(null)
    submitSession.reset()
  }

  const retrySubmit = () => {
    if (pendingPayload) {
      submitSession.mutate(pendingPayload, {
        onSuccess: (session) => setFinishedSession(session),
      })
    }
  }

  const activeDifficulty = activeGame ? difficultyByGame[activeGame] : 'easy'

  return (
    <AppShell>
      <PageHero
        icon={Brain}
        title="Jeux cognitifs de mémoire"
        subtitle="Des activités pour suivre votre progression, à votre rythme. Ces jeux ne sont pas un test médical."
      />

      {progressQuery.isError && (
        <WidgetError message={progressQuery.error.message} onRetry={() => void progressQuery.refetch()} />
      )}
      {sessionsQuery.isError && (
        <WidgetError message={sessionsQuery.error.message} onRetry={() => void sessionsQuery.refetch()} />
      )}

      {activeGame ? (
        <Card
          title={gameOptions.find((game) => game.type === activeGame)?.title}
          action={
            <Button variant="ghost" onClick={exitGame} aria-label="Retour à la liste des jeux">
              Retour aux jeux
            </Button>
          }
        >
          {submitSession.isPending && <p role="status">Enregistrement de votre partie…</p>}
          {submitSession.isError && (
            <WidgetError message={submitSession.error.message} onRetry={retrySubmit} />
          )}
          {finishedSession && (
            <div className="space-y-4" role="status" aria-live="polite">
              <Badge tone="teal">Bravo, continuez comme ça !</Badge>
              <p className="text-xl font-semibold text-text">
                Votre score : {finishedSession.score} / 100
              </p>
              <p className="text-sm text-text-muted">Un indicateur de progression, pour vous accompagner.</p>
              {previousSession && (
                <p className="text-sm text-text-muted">
                  Votre dernière partie : {previousSession.score} / 100.{' '}
                  {finishedSession.score < previousSession.score
                    ? 'Reprenez à votre rythme.'
                    : finishedSession.score > previousSession.score
                      ? 'Votre score progresse par rapport à la dernière partie.'
                      : 'Votre progression reste régulière.'}
                </p>
              )}
              <Button variant="secondary" onClick={exitGame}>
                Choisir un autre jeu
              </Button>
            </div>
          )}
          {!submitSession.isPending && !submitSession.isError && !finishedSession && (
            <>
              {activeGame === 'memory_pairs' && (
                <MemoryPairsGame
                  key={`${activeGame}-${activeDifficulty}`}
                  difficulty={activeDifficulty}
                  onFinish={(rawResult) =>
                    finishGame({ game_type: 'memory_pairs', difficulty: activeDifficulty, raw_result: rawResult })
                  }
                />
              )}
              {activeGame === 'sequence_recall' && (
                <SequenceRecallGame
                  key={`${activeGame}-${activeDifficulty}`}
                  difficulty={activeDifficulty}
                  onFinish={(rawResult) =>
                    finishGame({ game_type: 'sequence_recall', difficulty: activeDifficulty, raw_result: rawResult })
                  }
                />
              )}
              {activeGame === 'word_recall' && (
                <WordRecallGame
                  key={`${activeGame}-${activeDifficulty}`}
                  difficulty={activeDifficulty}
                  onFinish={(rawResult) =>
                    finishGame({ game_type: 'word_recall', difficulty: activeDifficulty, raw_result: rawResult })
                  }
                />
              )}
            </>
          )}
        </Card>
      ) : (
        <>
          {progressQuery.isLoading ? (
            <div className="grid gap-4 md:grid-cols-3">
              {gameOptions.map((game) => (
                <Skeleton key={game.type} className="h-64" />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {gameOptions.map((game) => {
                const suggested = progressQuery.data?.suggested_difficulty[game.type] ?? 'easy'
                const selected = difficultyByGame[game.type]
                return (
                  <Card key={game.type} title={game.title} className="flex flex-col">
                    <Gamepad2 className="mb-3 text-brand-teal" size={30} aria-hidden="true" />
                    <p className="mb-4 min-h-10 text-sm text-text-muted">{game.description}</p>
                    <Badge tone="teal" className="mb-3 w-fit">
                      Niveau conseillé : {difficultyLabels[suggested]}
                    </Badge>
                    <label className="mb-4 block text-sm font-medium text-text" htmlFor={`difficulty-${game.type}`}>
                      Choisir un niveau
                    </label>
                    <select
                      id={`difficulty-${game.type}`}
                      aria-label={`Niveau de difficulté pour ${game.title}`}
                      value={selected}
                      onChange={(event) =>
                        setDifficultyByGame((current) => ({
                          ...current,
                          [game.type]: event.target.value as Difficulty,
                        }))
                      }
                      className="mb-4 min-h-12 rounded-lg border border-border bg-surface px-3 text-text focus-visible:outline focus-visible:outline-4 focus-visible:outline-brand-blue"
                    >
                      {Object.entries(difficultyLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <Button className="mt-auto min-h-12" onClick={() => startGame(game.type)}>
                      Commencer
                    </Button>
                  </Card>
                )
              })}
            </div>
          )}
        </>
      )}
    </AppShell>
  )
}
