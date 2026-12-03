"use client";
import { SLOTS } from "@/lib/site";
import { outcomeOf, type PuzzleOutcome } from "@/lib/share";
import type { PuzzleInfo, PuzzleState } from "@/lib/types";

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
    <ol className="grid grid-cols-6 gap-2" aria-label="Today's puzzles">
      {puzzles.map((p, i) => {
        const o = outcomeOf(states[i]);
        const active = i === current;
        const slot = SLOTS[p.slot - 1];
        const done = o !== "open";
        return (
          <li key={i} className="min-w-0">
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-current={active ? "step" : undefined}
              aria-label={`Puzzle ${i + 1}, ${slot.label}, ${STATUS[o]}`}
              className={`group relative flex h-12 w-full items-center justify-center rounded-xl border-2 border-edge transition-transform duration-100 ${
                active ? "-translate-y-0.5 shadow-[0_4px_0_var(--edge)]" : "shadow-[0_2px_0_var(--edge)] hover:-translate-y-px"
              } ${o === "failed" ? "hatch" : ""}`}
              style={{
                backgroundColor: done && o !== "failed" ? slot.color : active ? "var(--card)" : "var(--paper-2)",
              }}
            >
              <span
                className={`font-display text-lg font-extrabold leading-none ${
                  done && o !== "failed" ? (p.slot === 6 ? "text-on-lvl-6" : "text-[#14152b]") : "text-ink"
                }`}
              >
                {o === "clean" || o === "assisted" ? (
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>
              {o === "assisted" && (
                <span className="absolute -right-1.5 -top-1.5 size-3.5 rounded-full border-2 border-edge bg-warn" aria-hidden="true" />
              )}
              {active && !done && (
                <span className="absolute inset-x-2 bottom-1 h-1 rounded-full" style={{ background: slot.color }} aria-hidden="true" />
              )}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
