"use client";
import { SLOTS } from "@/lib/site";
import { outcomeOf, type PuzzleOutcome } from "@/lib/share";
import type { PuzzleInfo, PuzzleState } from "@/lib/types";

const DOT: Record<PuzzleOutcome, string> = {
  clean: "bg-good",
  assisted: "bg-warn",
  failed: "bg-bad",
  open: "bg-line-2",
};

const STATUS: Record<PuzzleOutcome, string> = {
  clean: "solved",
  assisted: "solved with help",
  failed: "solution shown",
  open: "not solved yet",
};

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
    <ol className="grid grid-cols-6 gap-1.5" aria-label="Today's puzzles">
      {puzzles.map((p, i) => {
        const o = outcomeOf(states[i]);
        const active = i === current;
        const slot = SLOTS[p.slot - 1];
        return (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-current={active ? "step" : undefined}
              aria-label={`Puzzle ${i + 1}, ${slot.label}, ${STATUS[o]}`}
              className={`group relative flex w-full flex-col items-start gap-1 rounded-md border px-2 py-1.5 text-left transition-all ${
                active
                  ? "border-ink bg-card shadow-card"
                  : "border-line bg-transparent hover:border-line-2 hover:bg-card/60"
              }`}
            >
              <span className="flex w-full items-center justify-between">
                <span className={`font-display text-sm leading-none ${active ? "text-ink" : "text-ink-2"}`}>{i + 1}</span>
                <span className={`size-2 rounded-full transition-colors ${DOT[o]}`} aria-hidden="true" />
              </span>
              <span className="hidden w-full truncate text-[11px] leading-none text-muted sm:block">{slot.label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
