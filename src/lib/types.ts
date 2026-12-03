export type Uci = string;

export interface PuzzleInfo {
  idx: number;
  id: string;
  /**
   * Position before the opponent's setup move. Null for today's set until the
   * puzzle is opened, so nobody can study it before their clock starts.
   */
  fen: string | null;
  /** Opponent's setup move, played automatically. Null like `fen`. */
  setup: Uci | null;
  /** Number of moves the solver has to find. */
  userMoves: number;
  rating: number;
  themes: string[];
  openingTags: string[];
  slot: number;
  /** Only for past days. */
  gameUrl: string | null;
  /** Only for past days: moves after the setup move. */
  solution: Uci[] | null;
}

export interface DailySet {
  day: string;
  number: number;
  isToday: boolean;
  puzzles: PuzzleInfo[];
  serverNow: string;
}

export interface PuzzleState {
  idx: number;
  /** Moves applied so far, including the setup move. */
  ply: number;
  played: Uci[];
  mistakes: number;
  hints: number;
  revealed: boolean;
  finished: boolean;
  openedAt: string;
  elapsedMs: number | null;
  penaltyMs: number;
  solution: Uci[] | null;
  /** Today's themes are only sent once the puzzle is finished. */
  themes?: string[] | null;
  /** The puzzle's position and setup move, sent once it has been opened. */
  fen?: string;
  setup?: Uci;
  serverNow: string;
}

export interface RunState {
  day: string;
  startedAt: string;
  finishedAt: string | null;
  totalMs: number | null;
  solved: number;
  mistakes: number;
  hints: number;
  puzzles: PuzzleState[];
}

export interface MoveResult {
  correct: boolean;
  reply?: Uci | null;
  done?: boolean;
  finished?: boolean;
  state: PuzzleState;
}

export interface HintResult {
  from: string;
  to: string | null;
  state: PuzzleState;
}

export interface Profile {
  id: string;
  username: string | null;
  country: string | null;
  streak: number;
  bestStreak: number;
  freezes: number;
  lastPlayedDay: string | null;
  daysPlayed: number;
  puzzlesSolved: number;
  isAnonymous: boolean;
  email: string | null;
}

export interface LeaderboardRow {
  rank: number;
  /** null for guests and accounts without a username: shown as "Anonymous". */
  username: string | null;
  country: string | null;
  total_ms: number;
  solved: number;
  mistakes: number;
  hints: number;
  streak: number;
  is_me: boolean;
  /** Whether the viewer follows this player (false for guests). */
  following?: boolean;
}

/** A row on the "This week" or "All time" board. */
export interface PeriodRow {
  rank: number;
  username: string;
  country: string | null;
  days: number;
  /** Puzzles solved across those days. */
  solved: number;
  total_ms: number;
  avg_ms: number;
  avg_solved: number;
  streak: number;
  is_me: boolean;
  following?: boolean;
}

export type Period = "week" | "all";

export interface StreakRow {
  rank: number;
  username: string;
  country: string | null;
  streak: number;
  best_streak: number;
  days_played: number;
  is_me: boolean;
}

export interface DayStats {
  day: string;
  players: number;
  finishers: number;
  medianTotalMs: number | null;
  bestTotalMs: number | null;
  perfect: number;
  puzzles: { idx: number; finished: number; solved: number; clean: number; medianMs: number | null }[];
}
