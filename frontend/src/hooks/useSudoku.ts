import { useMutation, useQuery } from '@tanstack/react-query'
import { gamesApi } from '../api/gamesApi'
import type { Difficulty } from '../types'
import { useAuthAdapter } from './useAuthAdapter'

export const useSudokuPuzzle = (difficulty: Difficulty) => {
  const auth = useAuthAdapter()
  return useQuery({
    queryKey: ['games', 'sudoku', 'new', difficulty],
    queryFn: () => gamesApi.getSudoku(difficulty, auth),
    staleTime: 0,
  })
}

export const useSudokuHint = () => {
  const auth = useAuthAdapter()
  return useMutation({
    mutationFn: (payload: { puzzle_id: string; grid: number[][] }) =>
      gamesApi.submitSudokuHint(payload, auth),
  })
}
