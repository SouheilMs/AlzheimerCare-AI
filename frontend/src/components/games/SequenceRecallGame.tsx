import { useEffect, useMemo, useState } from 'react'
import type { Difficulty, GameRawResult } from '../../types'

type SequenceResult = Extract<GameRawResult, { sequence_recalled: number }>

const sequenceLengths: Record<Difficulty, number> = { easy: 4, medium: 6, hard: 8 }
const tones = [
  { name: 'bleu', style: 'bg-brand-blue-soft text-brand-blue' },
  { name: 'turquoise', style: 'bg-brand-teal-soft text-brand-teal' },
  { name: 'ambre', style: 'bg-brand-amber-soft text-brand-amber' },
  { name: 'violet', style: 'bg-brand-indigo text-white' },
]

export const SequenceRecallGame = ({
  difficulty,
  onFinish,
}: {
  difficulty: Difficulty
  onFinish: (result: SequenceResult) => void
}) => {
  const length = sequenceLengths[difficulty]
  const sequence = useMemo(
    () => Array.from({ length }, (_, index) => (index * 3 + 1) % tones.length),
    [length],
  )
  const [phase, setPhase] = useState<'showing' | 'recall'>('showing')
  const [highlighted, setHighlighted] = useState(0)
  const [position, setPosition] = useState(0)
  const [errors, setErrors] = useState(0)
  const [startedAt] = useState(() => Date.now())

  useEffect(() => {
    if (phase !== 'showing') return
    const timeout = window.setTimeout(() => {
      if (highlighted + 1 >= sequence.length) {
        setPhase('recall')
      } else {
        setHighlighted((index) => index + 1)
      }
    }, 700)
    return () => window.clearTimeout(timeout)
  }, [highlighted, phase, sequence.length])

  const chooseTone = (index: number) => {
    if (phase !== 'recall') return
    if (index !== sequence[position]) {
      setErrors((count) => count + 1)
      setPosition(0)
      return
    }
    if (position + 1 === sequence.length) {
      const result: SequenceResult = {
        sequence_recalled: length,
        sequence_length: length,
        errors,
        duration_seconds: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
      }
      onFinish(result)
      return
    }
    setPosition((current) => current + 1)
  }

  return (
    <section className="space-y-4" aria-label="Jeu de rappel de séquence">
      <p className="text-sm text-text-muted" aria-live="polite">
        {phase === 'showing' ? 'Observez la séquence, puis reproduisez-la.' : 'À vous de reproduire la séquence.'}
      </p>
      {phase === 'showing' && (
        <p className="min-h-8 text-center text-lg font-semibold text-text" aria-label="Séquence à mémoriser">
          {tones[sequence[highlighted]].name}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        {tones.map((tone, index) => (
          <button
            key={tone.name}
            type="button"
            onClick={() => chooseTone(index)}
            disabled={phase !== 'recall'}
            aria-label={`Choisir ${tone.name}`}
            className={`min-h-24 rounded-2xl text-lg font-semibold focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-brand-blue disabled:opacity-70 ${tone.style}`}
          >
            {tone.name}
          </button>
        ))}
      </div>
      {phase === 'recall' && (
        <p className="text-sm text-text-muted" aria-live="polite">
          Éléments rappelés : {position} sur {length}
        </p>
      )}
    </section>
  )
}
