import { addDays } from "./date";
import { outcomeOf, totalMs, type PuzzleOutcome } from "./share";
import { SITE } from "./site";
import type { PuzzleState } from "./types";

/**
 * A result packed into a URL segment, like Wordle's emoji grid but linkable:
 * "186-ccafco-305" is set #186, the six outcomes and 305 seconds; "-s12" adds
 * a 12-day streak. No account or database lookup is needed to render it.
 */
export interface SharedResult {
  number: number;
  outcomes: PuzzleOutcome[];
  seconds: number;
  streak: number | null;
}

const LETTER: Record<PuzzleOutcome, string> = { clean: "c", assisted: "a", failed: "f", open: "o" };
const FROM_LETTER: Record<string, PuzzleOutcome> = { c: "clean", a: "assisted", f: "failed", o: "open" };
const CODE = /^(\d{1,5})-([cafo]{6})-(\d{1,6})(?:-s(\d{1,5}))?$/;

export function encodeResult(opts: { number: number; states: (PuzzleState | undefined)[]; streak?: number | null }): string {
  const grid = Array.from({ length: 6 }, (_, i) => LETTER[outcomeOf(opts.states[i])]).join("");
  const secs = Math.round(totalMs(opts.states) / 1000);
  const streak = opts.streak && opts.streak > 1 ? `-s${opts.streak}` : "";
  return `${opts.number}-${grid}-${secs}${streak}`;
}

export function decodeResult(code: string): SharedResult | null {
  const m = CODE.exec(code);
  if (!m) return null;
  const number = Number(m[1]);
  if (number < 1) return null;
  return {
    number,
    outcomes: [...m[2]].map((ch) => FROM_LETTER[ch]),
    seconds: Number(m[3]),
    streak: m[4] ? Number(m[4]) : null,
  };
}

export const dayOfSet = (number: number) => addDays(SITE.firstDay, number - 1);

export const solvedCount = (r: SharedResult) => r.outcomes.filter((o) => o === "clean" || o === "assisted").length;
