import type { Square } from "chess.js";

/** Noob Mode: units hold levels, levels hold steps. All content lives in curriculum/. */

export type Side = "w" | "b";
export type Arrow = [Square, Square];

/** Things every step can draw on its board. */
export interface BoardDecor {
  /** Optional heading over the step text. */
  title?: string;
  /** Position to show. Kings are optional (lesson boards can hold a single piece). */
  fen?: string;
  /** Squares to light up. */
  highlights?: Square[];
  /** Arrows to draw. */
  arrows?: Arrow[];
  /** Flip the board so Black is at the bottom. */
  flip?: boolean;
}

/** A card with text and maybe a board. The player presses Continue. */
export interface InfoStep extends BoardDecor {
  kind: "info";
  text: string;
}

/** Tap every square in `answer`. Wrong taps are mistakes. */
export interface TapStep extends BoardDecor {
  kind: "tap";
  text: string;
  answer: Square[];
  /** Shown after the last right tap. */
  done?: string;
}

/**
 * Move your piece(s) around to land on every star. The other side never moves:
 * its pieces are walls (or things to take). `capture: true` means the goal is to
 * take every piece of the other colour instead of collecting stars.
 */
export interface StarsStep extends BoardDecor {
  kind: "stars";
  fen: string;
  text: string;
  stars?: Square[];
  capture?: boolean;
  /** Most moves allowed before the step resets; defaults to stars + 4. */
  par?: number;
}

/** Pick one answer. */
export interface ChoiceStep extends BoardDecor {
  kind: "choice";
  text: string;
  options: string[];
  answer: number;
  /** Shown after answering. */
  explain?: string;
}

/** Tap the squares where a piece goes when setting up the board. Each right tap places it. */
export interface PlaceStep {
  kind: "place";
  /** The board before this step. */
  fen: string;
  text: string;
  /** Piece in FEN letter form: "R" white rook, "n" black knight. */
  piece: string;
  squares: Square[];
}

/** What counts as a right move in a `move` step. */
export type MoveGoal =
  /** Play this exact line: your moves at even indexes, the replies at odd ones (UCI). */
  | { type: "line"; moves: string[] }
  /** Any move that gives checkmate. */
  | { type: "mate" }
  /** Any move that gives check. */
  | { type: "check" }
  /** Any legal move. */
  | { type: "any" }
  /** Any move that lands on one of these squares. */
  | { type: "to"; squares: Square[]; piece?: string }
  /** Any move that castles. */
  | { type: "castle"; side?: "k" | "q" }
  /** Any legal move that leaves you not in check (used when you start in check). */
  | { type: "escape"; how?: "move" | "block" | "capture" }
  /** Any move after which the other side has no mate in one (stop a threat). */
  | { type: "nomate" };

/** Play one (or a few) moves from a position. */
export interface MoveStep extends BoardDecor {
  kind: "move";
  fen: string;
  text: string;
  goal: MoveGoal;
  /** Shown after the right move. */
  done?: string;
  /** Shown on a wrong move. Falls back to a generic line. */
  wrong?: string;
}

export type PlayGoal =
  /** Checkmate the other side. */
  | "mate"
  /** First to reach the last rank (pawn games) wins; also win by taking everything. */
  | "promote"
  /** Take every piece of the other colour. */
  | "capture-all"
  /** Play `moves` moves without losing a piece for nothing (opening practice). */
  | "develop"
  /** A whole game: checkmate wins, a draw is fine, a loss can be replayed. */
  | "game";

export type BotStyle =
  /** Picks legal moves at random, takes a free piece half the time. */
  | "random"
  /** Looks one move ahead, with noise. */
  | "easy"
  /** Two moves ahead. Still makes mistakes. */
  | "fair"
  /** For a lone king: runs to the middle and away from mate. */
  | "defend"
  /** Pawn race: pushes, takes when it can. */
  | "pawns";

/** Play a position out against the computer. */
export interface PlayStep extends BoardDecor {
  kind: "play";
  fen: string;
  text: string;
  goal: PlayGoal;
  bot: BotStyle;
  /** Side the player has. Default white. */
  side?: Side;
  /** For "develop" and as a cap for "mate": how many of your moves. */
  moves?: number;
  /** Shown when the player wins. */
  done?: string;
}

export type Step = InfoStep | TapStep | StarsStep | ChoiceStep | PlaceStep | MoveStep | PlayStep;

export interface Lesson {
  /** Stable id, saved on the server. Never rename one that shipped. */
  id: string;
  title: string;
  /** One short line on the path. */
  blurb: string;
  /** Piece letter for the path button, or a glyph name. */
  icon: "board" | "k" | "q" | "r" | "b" | "n" | "p" | "check" | "mate" | "castle" | "star" | "swords" | "flag" | "book";
  steps: Step[];
}

export interface Unit {
  id: string;
  title: string;
  blurb: string;
  /** Background of the unit banner. */
  color: string;
  /** Text on the banner; dark by default, white on dark colours. */
  ink?: string;
  lessons: Lesson[];
}
