import Link from "next/link";
import { SLOTS } from "@/lib/site";
import { formatShortDate } from "@/lib/date";
import { dayHref } from "@/lib/calendar";
import { puzzlePosition } from "@/lib/chess";
import type { ThemePuzzle } from "@/lib/archive";
import { StaticBoard } from "@/components/static-board";

export function themePuzzleHref(p: ThemePuzzle): string {
  return `${dayHref(p.day)}#puzzle-${p.idx + 1}`;
}

/** Board thumbnails linking to the day each puzzle appeared. */
export function ThemePuzzleGrid({ puzzles }: { puzzles: ThemePuzzle[] }) {
  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
      {puzzles.map((p) => {
        const pos = puzzlePosition(p.fen, p.setup);
        if (!pos) return null;
        const side = pos.toMove === "white" ? "White" : "Black";
        const slot = SLOTS[p.idx];
        return (
          <li key={`${p.day}-${p.idx}`}>
            <Link
              href={themePuzzleHref(p)}
              className="card group flex h-full flex-col p-2 transition-transform hover:-translate-y-0.5 sm:p-2.5"
            >
              <StaticBoard fen={pos.fen} lastMove={pos.lastMove} coords={false} accent={slot?.color} />
              <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
                <span className="truncate text-sm font-bold text-ink group-hover:text-accent">
                  {formatShortDate(p.day)}
                </span>
                <span className="tabular shrink-0 font-mono text-xs font-bold text-muted">
                  <span className="sr-only">Set </span>#{p.number}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 px-0.5 pb-0.5 text-xs font-semibold text-ink-2">
                <span
                  className="rounded-full border-2 border-edge px-1.5 py-px text-[0.7rem] font-bold"
                  style={{ background: slot?.color, color: slot?.slot === 6 ? "#fff" : "#14152b" }}
                >
                  {slot?.label}
                </span>
                <span className="tabular font-mono font-bold text-ink">
                  <span className="sr-only">Rating </span>
                  {p.rating}
                </span>
                <span className="basis-full text-muted">{side} to move</span>
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
