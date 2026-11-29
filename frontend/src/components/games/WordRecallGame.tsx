import { useState } from 'react'
import type { Difficulty, GameRawResult } from '../../types'
import { Button } from '../ui'

type WordResult = Extract<GameRawResult, { words_recalled: number }>

const wordCounts: Record<Difficulty, number> = { easy: 5, medium: 8, hard: 12 }
const words = [
  'Lune',
  'Jardin',
  'Livre',
  'Rivière',
  'Chanson',
  'Citron',
  'Fenêtre',
  'Étoile',
  'Valise',
  'Bougie',
  'Montagne',
  'Bateau',
]
const distractors = ['Pomme', 'Chaise', 'Pluie', 'Tasse', 'Papillon', 'Clé']

export const WordRecallGame = ({
  difficulty,
  onFinish,
}: {
  difficulty: Difficulty
  onFinish: (result: WordResult) => void
}) => {
  const total = wordCounts[difficulty]
  const [startedAt] = useState(() => Date.now())
  const [recalling, setRecalling] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const targets = words.slice(0, total)
  const choices = [...targets, ...distractors.slice(0, difficulty === 'hard' ? 6 : 3)]

  const toggleWord = (word: string) => {
    setSelected((current) =>
      current.includes(word) ? current.filter((item) => item !== word) : [...current, word],
    )
  }

  const finish = () => {
    const wordsRecalled = selected.filter((word) => targets.includes(word)).length
    const errors = selected.filter((word) => !targets.includes(word)).length + total - wordsRecalled
    const result: WordResult = {
      words_recalled: wordsRecalled,
      words_total: total,
      errors,
      duration_seconds: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
    }
    onFinish(result)
  }

  return (
    <section className="space-y-4" aria-label="Jeu de rappel de mots">
      {!recalling ? (
        <>
          <p className="text-sm text-text-muted">Prenez le temps de mémoriser ces mots.</p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Mots à mémoriser">
            {targets.map((word) => (
              <li key={word} className="rounded-xl bg-brand-teal-soft p-3 text-center font-semibold text-brand-teal">
                {word}
              </li>
            ))}
          </ul>
          <Button className="min-h-12" onClick={() => setRecalling(true)}>
            J’ai mémorisé les mots
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm text-text-muted">Sélectionnez les mots dont vous vous souvenez.</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Mots proposés">
            {choices.map((word) => {
              const isSelected = selected.includes(word)
              return (
                <button
                  key={word}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleWord(word)}
                  className={`min-h-12 rounded-xl border px-3 py-2 font-semibold focus-visible:outline focus-visible:outline-4 focus-visible:outline-brand-blue ${
                    isSelected ? 'border-brand-teal bg-brand-teal-soft text-brand-teal' : 'bg-surface text-text'
                  }`}
                >
                  {word}
                </button>
              )
            })}
          </div>
          <Button className="min-h-12" onClick={finish}>
            Terminer
          </Button>
        </>
      )}
    </section>
  )
}
