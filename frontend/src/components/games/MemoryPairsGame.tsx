import { useEffect, useRef, useState } from 'react'
import type { Difficulty, GameRawResult } from '../../types'
import { Button } from '../ui'

type MemoryResult = Extract<GameRawResult, { pairs_found: number }>

const pairCounts: Record<Difficulty, number> = { easy: 3, medium: 4, hard: 6 }
const symbols = ['Soleil', 'Fleur', 'Lune', 'Oiseau', 'Nuage', 'Arbre']

export const MemoryPairsGame = ({
  difficulty,
  onFinish,
}: {
  difficulty: Difficulty
  onFinish: (result: MemoryResult) => void
}) => {
  const pairTotal = pairCounts[difficulty]
  const [deck] = useState(() => {
    const cards = symbols.slice(0, pairTotal).flatMap((symbol) => [symbol, symbol])
    return cards.sort(() => Math.random() - 0.5)
  })
  const [selected, setSelected] = useState<number[]>([])
  const [matched, setMatched] = useState<number[]>([])
  const [errors, setErrors] = useState(0)
  const [locked, setLocked] = useState(false)
  const [startedAt] = useState(() => Date.now())
  const mismatchTimeout = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (mismatchTimeout.current !== null) window.clearTimeout(mismatchTimeout.current)
    },
    [],
  )

  const chooseCard = (index: number) => {
    if (locked || matched.includes(index) || selected.includes(index)) return
    if (selected.length === 0) {
      setSelected([index])
      return
    }

    const first = selected[0]
    const nextSelection = [first, index]
    setSelected(nextSelection)
    if (deck[first] === deck[index]) {
      const nextMatched = [...matched, ...nextSelection]
      setMatched(nextMatched)
      setSelected([])
      if (nextMatched.length === deck.length) {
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
    setLocked(true)
    mismatchTimeout.current = window.setTimeout(() => {
      mismatchTimeout.current = null
      setSelected([])
      setLocked(false)
    }, 700)
  }

  return (
    <section className="space-y-4" aria-label="Jeu des paires de cartes">
      <p className="text-sm text-text-muted">Retrouvez les cartes qui vont ensemble, à votre rythme.</p>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4" role="group" aria-label="Cartes à associer">
        {deck.map((symbol, index) => {
          const revealed = selected.includes(index) || matched.includes(index)
          return (
            <button
              key={`${symbol}-${index}`}
              type="button"
              onClick={() => chooseCard(index)}
              disabled={matched.includes(index)}
              aria-label={`Carte ${index + 1}${revealed ? `, ${symbol}` : ', cachée'}`}
              className="min-h-20 rounded-xl border-2 border-brand-teal bg-brand-teal-soft p-3 text-lg font-semibold text-brand-teal focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-brand-blue disabled:cursor-default"
            >
              {revealed ? symbol : '?'}
            </button>
          )
        })}
      </div>
      <p className="text-sm text-text-muted" aria-live="polite">
        Paires retrouvées : {matched.length / 2} sur {pairTotal}
      </p>
      <Button variant="secondary" onClick={() => window.history.back()}>
        Quitter le jeu
      </Button>
    </section>
  )
}
