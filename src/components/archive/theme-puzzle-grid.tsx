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
    <ol className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {puzzles.map((p) => {
        const pos = puzzlePosition(p.fen, p.setup);
        if (!pos) return null;
        const side = pos.toMove === "white" ? "White" : "Black";
        return (
          <li key={`${p.day}-${p.idx}`}>
            <Link href={themePuzzleHref(p)} className="group block">
              <div className="overflow-hidden rounded-[3px] shadow-card transition-transform group-hover:-translate-y-0.5">
                <StaticBoard fen={pos.fen} lastMove={pos.lastMove} coords={false} />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between gap-2 text-sm">
                <span className="text-ink group-hover:underline group-hover:underline-offset-4">
                  {formatShortDate(p.day)}
                </span>
                <span className="tabular text-muted">{p.rating}</span>
              </div>
              <p className="text-xs text-muted">
                #{p.number} · {SLOTS[p.idx]?.label} · {side} to move
              </p>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
