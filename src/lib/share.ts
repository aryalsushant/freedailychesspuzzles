import { formatClock } from "./date";
import { SITE } from "./site";
import type { PuzzleState } from "./types";

export type PuzzleOutcome = "clean" | "assisted" | "failed" | "open";

export function outcomeOf(s: PuzzleState | undefined): PuzzleOutcome {
  if (!s || !s.finished) return "open";
  if (s.revealed) return "failed";
  if (s.mistakes > 0 || s.hints > 0) return "assisted";
  return "clean";
}

const SQUARE: Record<PuzzleOutcome, string> = {
  clean: "🟩",
  assisted: "🟨",
  failed: "🟥",
  open: "⬜",
};

export function totalMs(states: (PuzzleState | undefined)[]): number {
  return states.reduce((sum, s) => sum + (s?.finished ? (s.elapsedMs ?? 0) + s.penaltyMs : 0), 0);
}

export function shareText(opts: {
  number: number;
  states: (PuzzleState | undefined)[];
  streak?: number;
  rank?: { rank: number | null; of: number } | null;
  practice?: boolean;
  url?: string;
}): string {
  const { number, states, streak, rank, practice } = opts;
  const solved = states.filter((s) => outcomeOf(s) === "clean" || outcomeOf(s) === "assisted").length;
  const grid = Array.from({ length: 6 }, (_, i) => SQUARE[outcomeOf(states[i])]).join("");
  const lines = [
    `Daily Chess Puzzles #${number} · ${solved}/6 · ${formatClock(totalMs(states))}${practice ? " (practice)" : ""}`,
    grid,
  ];
  const brag: string[] = [];
  if (streak && streak > 1) brag.push(`🔥 ${streak}-day streak`);
  if (rank?.rank && rank.of >= 10) {
    const pct = Math.max(1, Math.ceil((rank.rank / rank.of) * 100));
    if (pct <= 50) brag.push(`Top ${pct}% today`);
  }
  if (brag.length) lines.push(brag.join(" · "));
  lines.push(opts.url ?? SITE.domain);
  return lines.join("\n");
}
