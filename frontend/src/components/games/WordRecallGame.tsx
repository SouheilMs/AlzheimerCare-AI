import { useState } from 'react'
import type { Difficulty, GameRawResult } from '../../types'
import { Button } from '../ui'

type WordResult = Extract<GameRawResult, { words_recalled: number }>

const wordCounts: Record<Difficulty, number> = { easy: 5, medium: 8, hard: 12 }
const icons: Record<string, string> = {
  Lune: '🌙', Jardin: '🌷', Livre: '📖', Rivière: '🏞️', Chanson: '🎵', Citron: '🍋',
  Fenêtre: '🪟', Étoile: '⭐', Valise: '🧳', Bougie: '🕯️', Montagne: '⛰️', Bateau: '⛵',
  Pomme: '🍎', Chaise: '🪑', Pluie: '🌧️', Tasse: '☕', Papillon: '🦋', Clé: '🔑',
}
const allWords = Object.keys(icons)
const words = allWords.slice(0, 12)
const distractors = allWords.slice(12)
const shuffle = (items: string[]) => [...items].sort(() => Math.random() - 0.5)

export const WordRecallGame = ({
  difficulty,
  onFinish,
}: {
  difficulty: Difficulty
  onFinish: (result: WordResult) => void
}) => {
  const total = wordCounts[difficulty]
  const [{ targets, choices }] = useState(() => {
    const picked = shuffle(words).slice(0, total)
    const extra = distractors.slice(0, difficulty === 'hard' ? 6 : 3)
    return { targets: picked, choices: shuffle([...picked, ...extra]) }
  })
  const [startedAt] = useState(() => Date.now())
  const [recalling, setRecalling] = useState(false)
  const [selected, setSelected] = useState<string[]>([])

  const toggle = (word: string) =>
    setSelected((current) =>
      current.includes(word) ? current.filter((item) => item !== word) : [...current, word],
    )

  const finish = () => {
    const recalled = selected.filter((word) => targets.includes(word)).length
    onFinish({
      words_recalled: recalled,
      words_total: total,
      errors: selected.length - recalled + total - recalled,
      duration_seconds: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
    })
  }

  return (
    <section className="space-y-5" aria-label="Jeu de rappel de mots">
      <p className="text-2xl text-text">
        {recalling ? '👆 Touchez les images que vous avez vues.' : '👀 Regardez bien ces images.'}
      </p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {(recalling ? choices : targets).map((word) => (
          <button
            key={word}
            type="button"
            disabled={!recalling}
            aria-pressed={selected.includes(word)}
            onClick={() => toggle(word)}
            className={`rounded-3xl border-4 p-6 transition duration-300 motion-safe:enabled:hover:scale-105 ${
              selected.includes(word) ? 'border-brand-blue bg-brand-blue-soft' : 'border-brand-teal bg-brand-teal-soft'
            }`}
          >
            <span aria-hidden="true" className={`block text-7xl ${recalling ? '' : 'motion-safe:animate-bounce'}`}>
              {icons[word]}
            </span>
            <span className="block text-3xl font-bold text-text">{word}</span>
          </button>
        ))}
      </div>
      <Button className="min-h-16 w-full text-2xl" onClick={recalling ? finish : () => setRecalling(true)}>
        {recalling ? '✅ Terminer' : '👍 J’ai mémorisé'}
      </Button>
    </section>
  )
}