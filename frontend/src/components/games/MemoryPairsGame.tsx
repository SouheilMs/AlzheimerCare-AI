import { useEffect, useRef, useState } from 'react'
import type { Difficulty, GameRawResult } from '../../types'
import { Button } from '../ui'

type MemoryResult = Extract<GameRawResult, { pairs_found: number }>

const pairCounts: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 6 }
const cardsList = [
  { name: 'Soleil', icon: '☀️' },
  { name: 'Fleur', icon: '🌸' },
  { name: 'Lune', icon: '🌙' },
  { name: 'Oiseau', icon: '🐦' },
  { name: 'Nuage', icon: '☁️' },
  { name: 'Arbre', icon: '🌳' },
]

export const MemoryPairsGame = ({
  difficulty,
  onFinish,
}: {
  difficulty: Difficulty
  onFinish: (result: MemoryResult) => void
}) => {
  const pairTotal = pairCounts[difficulty]
  const [deck] = useState(() =>
    cardsList.slice(0, pairTotal).flatMap((card) => [card, card]).sort(() => Math.random() - 0.5),
  )
  const [selected, setSelected] = useState<number[]>([])
  const [matched, setMatched] = useState<number[]>([])
  const [errors, setErrors] = useState(0)
  const [startedAt] = useState(() => Date.now())
  const timeout = useRef<number | null>(null)

  useEffect(() => () => {
    if (timeout.current !== null) window.clearTimeout(timeout.current)
  }, [])

  const chooseCard = (index: number) => {
    if (selected.length === 2 || selected.includes(index) || matched.includes(index)) return
    if (selected.length === 0) {
      setSelected([index])
      return
    }
    const first = selected[0]
    setSelected([first, index])
    if (deck[first].name === deck[index].name) {
      const next = [...matched, first, index]
      setMatched(next)
      setSelected([])
      if (next.length === deck.length) {
        onFinish({
          pairs_found: pairTotal,
          pairs_total: pairTotal,
          errors,
          duration_seconds: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
        })
      }
      return
    }
    setErrors((count) => count + 1)
    timeout.current = window.setTimeout(() => setSelected([]), 1500)
  }

  return (
    <section className="space-y-5" aria-label="Jeu des paires de cartes">
      <p className="text-2xl text-text">👀 Trouvez les deux images pareilles.</p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {deck.map((card, index) => {
          const found = matched.includes(index)
          const revealed = found || selected.includes(index)
          return (
            <button
              key={index}
              type="button"
              onClick={() => chooseCard(index)}
              aria-label={revealed ? card.name : `Carte ${index + 1} cachée`}
              className={`min-h-44 rounded-3xl border-4 shadow-md transition duration-500 motion-safe:hover:scale-105 ${
                found ? 'border-green-500 bg-green-100' : revealed ? 'border-brand-blue bg-surface' : 'border-brand-teal bg-brand-teal-soft'
              }`}
            >
              <span aria-hidden="true" className={`block text-7xl ${revealed ? 'motion-safe:animate-bounce' : ''}`}>
                {revealed ? card.icon : '❓'}
              </span>
              {revealed && <span className="block text-2xl font-bold text-text">{card.name}</span>}
            </button>
          )
        })}
      </div>
      <p className="text-2xl font-semibold text-text" aria-live="polite">
        ⭐ Paires trouvées : {matched.length / 2} sur {pairTotal}
      </p>
      <Button variant="secondary" className="min-h-12" onClick={() => window.history.back()}>
        Quitter le jeu
      </Button>
    </section>
  )
}