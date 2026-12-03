import { useEffect, useMemo, useRef, useState } from 'react'
import type { Difficulty, GameResultPayload } from '../../types'
import { useSudokuHint, useSudokuPuzzle } from '../../hooks/useSudoku'
import { Button, Skeleton, WidgetError } from '../ui'

type SudokuPayload = Extract<GameResultPayload, { game_type: 'sudoku' }>

export const SudokuGame = ({
  difficulty,
  onFinish,
}: {
  difficulty: Difficulty
  onFinish: (payload: SudokuPayload) => void
}) => {
  const query = useSudokuPuzzle(difficulty)
  const hint = useSudokuHint()
  const [grid, setGrid] = useState<number[][]>([])
  const [puzzleId, setPuzzleId] = useState('')
  const [selected, setSelected] = useState<[number, number] | null>(null)
  const [startedAt] = useState(() => Date.now())
  const [elapsed, setElapsed] = useState(0)
  const [checked, setChecked] = useState(false)
  const cellRefs = useRef(new Map<string, HTMLButtonElement>())

  useEffect(() => {
    if (query.data) {
      setGrid(query.data.grid.map((row) => [...row]))
      setPuzzleId(query.data.puzzle_id)
    }
  }, [query.data])
  useEffect(() => {
    if (difficulty === 'easy') return
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000)
    return () => window.clearInterval(timer)
  }, [difficulty, startedAt])

  const size = query.data?.size ?? 0
  const givens = query.data?.grid ?? []
  const hintsUsed = hint.data?.hints_used ?? 0
  const conflicts = useMemo(() => {
    const conflicted = new Set<string>()
    for (let row = 0; row < size; row += 1) {
      for (let column = 0; column < size; column += 1) {
        const value = grid[row]?.[column]
        if (!value) continue
        if (grid[row].some((other, index) => index !== column && other === value) ||
          grid.some((other, index) => index !== row && other[column] === value)) {
          conflicted.add(`${row}-${column}`)
        }
      }
    }
    return conflicted
  }, [grid, size])

  if (query.isLoading || query.isFetching) return <Skeleton className="h-96 w-full" />
  if (query.isError) return <WidgetError message={query.error.message} onRetry={() => void query.refetch()} />
  if (!size) return null

  const updateCell = (value: number) => {
    if (!selected || givens[selected[0]]?.[selected[1]]) return
    setGrid((current) => current.map((row, rowIndex) =>
      row.map((cell, columnIndex) => rowIndex === selected[0] && columnIndex === selected[1] ? value : cell),
    ))
    setChecked(false)
  }
  const requestHint = () => {
    hint.mutate({ puzzle_id: puzzleId, grid }, {
      onSuccess: (result) => {
        setPuzzleId(result.puzzle_id)
        setGrid(result.grid)
        setSelected([result.row, result.column])
      },
    })
  }
  const finish = () => {
    const errors = conflicts.size
    const payload: SudokuPayload = {
      game_type: 'sudoku',
      difficulty,
      puzzle_id: puzzleId,
      grid,
      duration_seconds: elapsed || Math.floor((Date.now() - startedAt) / 1000),
      hints_used: hintsUsed,
      errors,
    }
    onFinish(payload)
  }
  const handleKey = (event: React.KeyboardEvent<HTMLButtonElement>, row: number, column: number) => {
    let next: [number, number] | null = null
    if (event.key === 'ArrowUp') next = [Math.max(0, row - 1), column]
    if (event.key === 'ArrowDown') next = [Math.min(size - 1, row + 1), column]
    if (event.key === 'ArrowLeft') next = [row, Math.max(0, column - 1)]
    if (event.key === 'ArrowRight') next = [row, Math.min(size - 1, column + 1)]
    if (next) {
      event.preventDefault()
      setSelected(next)
      cellRefs.current.get(`${next[0]}-${next[1]}`)?.focus()
    }
    if (/^[1-9]$/.test(event.key) && Number(event.key) <= size) updateCell(Number(event.key))
    if (event.key === 'Backspace' || event.key === 'Delete') updateCell(0)
  }

  return (
    <section className="space-y-5" aria-label="Jeu de Sudoku">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base text-text-muted">Choisissez une case, puis un chiffre.</p>
        {difficulty !== 'easy' && <p className="text-base font-semibold text-text" aria-label="Temps écoulé">Temps : {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</p>}
      </div>
      <div className="mx-auto grid max-w-xl gap-0.5 border-2 border-brand-blue bg-brand-blue p-1" role="grid" aria-label={`Grille de Sudoku ${size} par ${size}`} style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
        {grid.flatMap((row, rowIndex) => row.map((value, columnIndex) => {
          const fixed = Boolean(givens[rowIndex]?.[columnIndex])
          const active = selected?.[0] === rowIndex && selected[1] === columnIndex
          const conflict = conflicts.has(`${rowIndex}-${columnIndex}`)
          const rightBorder = (columnIndex + 1) % (size === 4 ? 2 : 3) === 0 && columnIndex < size - 1
          const bottomBorder = (rowIndex + 1) % (size === 4 ? 2 : size === 6 ? 2 : 3) === 0 && rowIndex < size - 1
          return (
            <button
              key={`${rowIndex}-${columnIndex}`}
              ref={(element) => {
                const key = `${rowIndex}-${columnIndex}`
                if (element) cellRefs.current.set(key, element)
                else cellRefs.current.delete(key)
              }}
              type="button"
              role="gridcell"
              aria-label={`Ligne ${rowIndex + 1}, colonne ${columnIndex + 1}${fixed ? ', chiffre donné' : ''}`}
              aria-selected={active}
              aria-readonly={fixed}
              onClick={() => setSelected([rowIndex, columnIndex])}
              onKeyDown={(event) => handleKey(event, rowIndex, columnIndex)}
              className={`aspect-square min-h-10 text-xl font-semibold focus-visible:z-10 focus-visible:outline focus-visible:outline-4 focus-visible:outline-brand-blue ${
                fixed ? 'bg-brand-blue-soft text-brand-blue' : 'bg-surface text-text'
              } ${active ? 'ring-4 ring-brand-teal' : ''} ${conflict ? 'bg-amber-100 text-amber-900' : ''} ${
                rightBorder ? 'mr-1' : ''
              } ${bottomBorder ? 'mb-1' : ''}`}
            >
              {value || ''}
            </button>
          )
        }))}
      </div>
      {conflicts.size > 0 && (
        <p className="rounded-lg bg-amber-100 p-3 text-base font-medium text-amber-900" role="status">
          Ce chiffre apparaît déjà dans la ligne/colonne.
        </p>
      )}
      {checked && conflicts.size === 0 && (
        <p className="rounded-lg bg-brand-teal-soft p-3 text-base text-brand-teal" role="status">Votre grille semble cohérente.</p>
      )}
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-9" aria-label="Pavé numérique">
        {Array.from({ length: size }, (_, index) => index + 1).map((value) => (
          <Button key={value} variant="secondary" className="min-h-14 text-xl" onClick={() => updateCell(value)}>{value}</Button>
        ))}
        <Button variant="secondary" className="min-h-14" onClick={() => updateCell(0)}>Effacer</Button>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" className="min-h-12" disabled={!selected || Boolean(givens[selected[0]]?.[selected[1]])} onClick={() => updateCell(0)}>Effacer la case</Button>
        <Button variant="secondary" className="min-h-12" disabled={hint.isPending} onClick={requestHint}>
          {hint.isPending ? 'Un instant…' : 'Indice'}
        </Button>
        <Button variant="ghost" className="min-h-12" onClick={() => setChecked(true)}>Vérifier</Button>
        <Button className="min-h-12" onClick={finish}>Terminer</Button>
      </div>
      {hint.isError && <WidgetError message={hint.error.message} onRetry={requestHint} />}
    </section>
  )
}
