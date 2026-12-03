"use client";
import { SLOTS } from "@/lib/site";
import { outcomeOf, type PuzzleOutcome } from "@/lib/share";
import type { PuzzleInfo, PuzzleState } from "@/lib/types";

/** Tile colours borrowed from word games: green solved, yellow solved with help, grey shown. */
/** Level-select tiles: framed slabs, green solved, gold solved with help, grey shown. */
const TILE: Record<PuzzleOutcome, string> = {
  clean: "bg-good text-white [text-shadow:0_2px_0_rgb(0_0_0/0.25)]",
  assisted: "bg-warn text-ui",
  failed: "bg-[#878a8c] text-white",
  open: "bg-card text-ink",
};

const STATUS: Record<PuzzleOutcome, string> = {
  clean: "solved",
  assisted: "solved with help",
  failed: "solution shown",
  open: "not solved yet",
};

/** Puzzles are played in order: finished ones can be reviewed, plus the first unfinished one. */
export function reachable(count: number, states: Record<number, PuzzleState>, i: number): boolean {
  if (states[i]?.finished) return true;
  for (let k = 0; k < count; k++) if (!states[k]?.finished) return k === i;
  return false;
}

export function ProgressRail({
  puzzles,
  states,
  current,
  onSelect,
}: {
  puzzles: PuzzleInfo[];
  states: Record<number, PuzzleState>;
  current: number;
  onSelect: (i: number) => void;
}) {
  return (
    <ol className="grid grid-cols-6 gap-2" aria-label="Today's puzzles">
      {puzzles.map((p, i) => {
        const o = outcomeOf(states[i]);
        const active = i === current;
        const slot = SLOTS[p.slot - 1];
        const done = o !== "open";
        const locked = !reachable(puzzles.length, states, i);
        return (
          <li key={i} className="min-w-0">
            <button
              type="button"
              onClick={() => onSelect(i)}
              disabled={locked}
              aria-current={active ? "step" : undefined}
              aria-label={`Puzzle ${i + 1}, ${slot.label}, ${locked ? "locked until you finish the one before" : STATUS[o]}`}
              className={`font-display relative flex h-12 w-full items-center justify-center rounded-[12px] border-[2.5px] border-ui text-xl shadow-[inset_0_2px_0_rgb(255_255_255/0.4),0_3px_0_var(--ui)] transition-transform ${
                locked ? "cursor-not-allowed !bg-well !text-line-2 shadow-[inset_0_2px_0_rgb(0_0_0/0.08)]" : TILE[o]
              } ${active ? "-translate-y-0.5 outline-[3px] outline-offset-2 outline-ui [outline-style:solid]" : ""}`}
            >
              {o === "clean" || o === "assisted" ? (
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              ) : o === "failed" ? (
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" aria-hidden="true">
                  <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
                </svg>
              ) : locked ? (
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
              ) : (
                i + 1
              )}
            </button>
            <span className="mx-auto mt-2 block h-1.5 w-2/3 rounded-full border border-ui" style={{ background: slot.color, opacity: done || active ? 1 : 0.35 }} aria-hidden="true" />
          </li>
        );
      })}
    </ol>
  );
}
