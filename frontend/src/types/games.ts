export type GameType =
  | 'memory_pairs'
  | 'sequence_recall'
  | 'word_recall'
  | 'sudoku'
  | 'personal_questionnaire'
export type Difficulty = 'easy' | 'medium' | 'hard'
export type Trend = 'improving' | 'stable' | 'declining'

export type GameRawResult =
  | {
      pairs_found: number
      pairs_total: number
      errors: number
      duration_seconds: number
    }
  | {
      sequence_recalled: number
      sequence_length: number
      errors: number
      duration_seconds: number
    }
  | {
      words_recalled: number
      words_total: number
      errors: number
      duration_seconds: number
    }
  | {
      succeeded: number
      total: number
      errors: number
      hints_used?: number
      duration_seconds: number
    }
  | {
      categories: Record<string, Record<string, number>>
      question_results: Record<string, 'correct' | 'partial' | 'incorrect' | 'passed'>
      succeeded: number
      total: number
      errors: number
      duration_seconds: number
    }

export interface GameSession {
  id: number
  game_type: GameType
  difficulty: Difficulty
  score: number
  accuracy: number
  duration_seconds: number
  errors: number
  items_total: number
  completed: boolean
  raw_result: GameRawResult
  played_at: string
}

export type GameResultPayload =
  | { game_type: 'memory_pairs'; difficulty: Difficulty; raw_result: Extract<GameRawResult, { pairs_found: number }> }
  | {
      game_type: 'sequence_recall'
      difficulty: Difficulty
      raw_result: Extract<GameRawResult, { sequence_recalled: number }>
    }
  | { game_type: 'word_recall'; difficulty: Difficulty; raw_result: Extract<GameRawResult, { words_recalled: number }> }
  | {
      game_type: 'personal_questionnaire'
      difficulty: Difficulty
      answers: Record<string, unknown>
      duration_seconds: number
    }
  | {
      game_type: 'sudoku'
      difficulty: Difficulty
      puzzle_id: string
      grid: number[][]
      duration_seconds: number
      hints_used: number
      errors: number
    }

export type QuestionnaireAnswerType = 'number' | 'choice' | 'text' | 'names_list' | 'date'

export interface PublicQuestion {
  id: string
  text: string
  answer_type: QuestionnaireAnswerType
  options: string[]
  hint: string
}

export interface QuestionnaireQuestionsResponse {
  questions: PublicQuestion[]
}

export interface ReferenceProfile {
  first_name: string
  last_name: string
  age: string
  birth_date: string
  birth_city: string
  marital_status: string
  spouse_name: string
  children_count: string
  children_names: string
  grandchildren_count: string
  sibling_name: string
  current_city: string
  housing_type: string
  country: string
  former_occupation: string
  notable_school: string
  favorite_dish: string
  favorite_hobby: string
  updated_at: string | null
}

export interface SudokuPuzzle {
  puzzle_id: string
  size: number
  grid: number[][]
}

export interface SudokuHintResponse {
  puzzle_id: string
  grid: number[][]
  row: number
  column: number
  value: number
  hints_used: number
}

export interface WeeklyPoint {
  week_start: string
  average_score: number
  sessions: number
}

export interface DifficultyProgress {
  difficulty: Difficulty
  sessions: number
  best_score: number | null
  average_score: number | null
  last_session: Pick<GameSession, 'score' | 'played_at' | 'difficulty'> | null
  weekly: WeeklyPoint[]
  trend: Trend
}

export interface GameProgress {
  game_type: GameType
  sessions: number
  best_score: number | null
  average_score: number | null
  last_session: Pick<GameSession, 'score' | 'played_at' | 'difficulty'> | null
  weekly: WeeklyPoint[]
  trend: Trend
  difficulties: DifficultyProgress[]
  category_summary?: Record<string, Record<string, number>>
}

export interface GameProgressResponse {
  period_days: number
  games: GameProgress[]
  suggested_difficulty: Partial<Record<GameType, Difficulty>>
}

export interface GameSessionFilters {
  game_type?: GameType
  difficulty?: Difficulty
  limit?: number
}
