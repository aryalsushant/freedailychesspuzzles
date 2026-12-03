import { PENALTY, PUZZLES_PER_DAY } from "./site";

export interface PenaltyParts {
  mistakes: number;
  hints: number;
  /** Puzzles whose solution was revealed. In a finished run that's 6 - solved. */
  reveals: number;
}

export function penaltyParts(row: { solved: number; mistakes: number; hints: number }): PenaltyParts {
  return {
    mistakes: row.mistakes ?? 0,
    hints: row.hints ?? 0,
    reveals: Math.max(0, PUZZLES_PER_DAY - (row.solved ?? 0)),
  };
}

export function penaltyMs(p: PenaltyParts): number {
  return p.mistakes * PENALTY.mistake + p.hints * PENALTY.hint + p.reveals * PENALTY.reveal;
}

/** "2 wrong · 1 hint" or "" when clean. */
export function describePenalties(p: PenaltyParts): string {
  const parts: string[] = [];
  if (p.mistakes) parts.push(`${p.mistakes} wrong`);
  if (p.hints) parts.push(`${p.hints} ${p.hints === 1 ? "hint" : "hints"}`);
  if (p.reveals) parts.push(`${p.reveals} revealed`);
  return parts.join(" · ");
}

/** Long-form for tooltips and screen readers. */
export function explainPenalties(p: PenaltyParts): string {
  if (!p.mistakes && !p.hints && !p.reveals) return "No penalties";
  const parts: string[] = [];
  if (p.mistakes) parts.push(`${p.mistakes} wrong ${p.mistakes === 1 ? "move" : "moves"} (+${(p.mistakes * PENALTY.mistake) / 1000}s)`);
  if (p.hints) parts.push(`${p.hints} ${p.hints === 1 ? "hint" : "hints"} (+${(p.hints * PENALTY.hint) / 1000}s)`);
  if (p.reveals) parts.push(`${p.reveals} revealed (+${(p.reveals * PENALTY.reveal) / 1000}s)`);
  return parts.join(", ");
}
