import { useState } from 'react'
import type { Difficulty, GameType } from '../../types'
import { Button } from '../ui'
import { gameVisuals } from './gameVisuals'

const levels: Array<{ value: Difficulty; label: string }> = [
  { value: 'easy', label: 'Facile' },
  { value: 'medium', label: 'Moyen' },
  { value: 'hard', label: 'Difficile' },
]

export const GameCard = ({
  gameType,
  title,
  suggested,
  onStart,
}: {
  gameType: GameType
  title: string
  suggested?: Difficulty
  onStart: (difficulty: Difficulty) => void
}) => {
  const [choice, setChoice] = useState<Difficulty | null>(null)
  const level = choice ?? suggested ?? 'easy'
  const visual = gameVisuals[gameType]

  return (
    <article className="group overflow-hidden rounded-3xl border border-border bg-surface shadow-md transition duration-300 hover:shadow-xl motion-safe:hover:-translate-y-1">
      <div className={`flex h-40 items-center justify-center ${visual.background}`}>
        <span aria-hidden="true" className="text-8xl transition duration-300 motion-safe:group-hover:scale-110">
          {visual.emoji}
        </span>
      </div>
      <div className="space-y-4 p-5">
        <h3 className="text-2xl font-bold text-text">{title}</h3>
        <p className="text-xl text-text-muted">{visual.phrase}</p>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Choisir un niveau">
          {levels.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={level === value}
              onClick={() => setChoice(value)}
              className={`min-h-14 rounded-xl border-2 text-lg font-semibold ${
                level === value ? 'border-brand-blue bg-brand-blue-soft text-brand-blue' : 'border-border text-text'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <Button className="min-h-14 w-full text-xl" onClick={() => onStart(level)}>
          ▶ Jouer
        </Button>
      </div>
    </article>
  )
}