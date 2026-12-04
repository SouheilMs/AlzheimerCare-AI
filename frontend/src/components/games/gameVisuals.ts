import type { GameType } from '../../types'

export const gameVisuals: Record<GameType, { emoji: string; background: string; phrase: string }> = {
  memory_pairs: { emoji: '🃏', background: 'bg-teal-100', phrase: 'Trouvez les deux pareils' },
  sequence_recall: { emoji: '🎨', background: 'bg-violet-100', phrase: 'Répétez les couleurs' },
  word_recall: { emoji: '💬', background: 'bg-orange-100', phrase: 'Retenez les mots' },
  sudoku: { emoji: '🔢', background: 'bg-sky-100', phrase: 'Placez les chiffres' },
  personal_questionnaire: { emoji: '🏡', background: 'bg-pink-100', phrase: 'Parlez de vous' },
}