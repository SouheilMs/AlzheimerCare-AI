export type GameType = 'memory_pairs' | 'sequence_recall' | 'word_recall'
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
