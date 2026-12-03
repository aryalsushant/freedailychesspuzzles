import { SLOTS } from "@/lib/site";
import { formatClock } from "@/lib/date";
import { describePosition, formatLine, openingName, puzzlePosition, solutionSan } from "@/lib/chess";
import type { DayStats, PuzzleInfo } from "@/lib/types";
import { StaticBoard } from "@/components/static-board";
import { ThemeChips } from "./theme-chips";

type PuzzleStat = DayStats["puzzles"][number];

function pct(n: number, of: number) {
  return `${Math.round((n / of) * 100)}%`;
}

export function PuzzleCard({
  puzzle,
  stat,
  revealDetails,
}: {
  puzzle: PuzzleInfo;
  stat?: PuzzleStat;
  /** Past days: show themes, opening, solution and source game. */
  revealDetails: boolean;
}) {
  const pos = puzzlePosition(puzzle.fen, puzzle.setup);
  const slot = SLOTS[puzzle.slot - 1] ?? SLOTS[puzzle.idx];
  const side = pos?.toMove === "black" ? "Black" : "White";
  const line =
    revealDetails && puzzle.solution ? solutionSan(puzzle.fen, puzzle.setup, puzzle.solution) : [];
  const opening = revealDetails ? openingName(puzzle.openingTags) : null;
  const n = puzzle.idx + 1;

  return (
    <article
      id={`puzzle-${n}`}
      aria-labelledby={`puzzle-${n}-title`}
      className="grid scroll-mt-24 gap-5 rounded-lg border border-line bg-card p-4 shadow-card sm:grid-cols-[minmax(0,15rem)_1fr] sm:gap-6 sm:p-5"
    >
      <div className="mx-auto w-full max-w-[18rem] overflow-hidden rounded-[3px] sm:max-w-none">
        {pos ? (
          <StaticBoard
            fen={pos.fen}
            lastMove={pos.lastMove}
            label={`Puzzle ${n} position. ${describePosition(pos.fen)}`}
          />
        ) : (
          <div className="grid aspect-square place-items-center bg-paper-2 text-sm text-muted">Position unavailable</div>
        )}
      </div>

      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id={`puzzle-${n}-title`} className="font-display text-xl text-ink">
            <span className="tabular">{n}.</span> {slot.label}
          </h3>
          <span className="tabular text-sm text-muted">
            <span className="sr-only">Rating </span>
            {puzzle.rating}
          </span>
        </div>

        <p className="mt-1 text-sm text-ink-2">
          <span
            aria-hidden="true"
            className={`mr-1.5 inline-block size-2.5 rounded-full border border-ink/40 align-[-0.05em] ${
              side === "White" ? "bg-white" : "bg-ink"
            }`}
          />
          {side} to move
          {pos && (
            <span className="text-muted">
              {" "}
              after {pos.setupSan}
            </span>
          )}
        </p>

        {revealDetails && (
          <div className="mt-4">
            <ThemeChips themes={puzzle.themes} />
          </div>
        )}

        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          {opening && (
            <>
              <dt className="text-muted">Opening</dt>
              <dd className="text-ink-2">{opening}</dd>
            </>
          )}
          {stat && stat.finished > 0 && (
            <>
              <dt className="text-muted">Solved</dt>
              <dd className="tabular text-ink-2">
                {pct(stat.solved, stat.finished)} of {stat.finished.toLocaleString("en-US")}
                <span className="text-muted"> · {pct(stat.clean, stat.finished)} first try</span>
              </dd>
              {stat.medianMs != null && (
                <>
                  <dt className="text-muted">Median</dt>
                  <dd className="tabular text-ink-2">{formatClock(stat.medianMs)}</dd>
                </>
              )}
            </>
          )}
        </dl>

        {revealDetails ? (
          <div className="mt-4 flex flex-wrap items-start gap-x-5 gap-y-3">
            {line.length > 0 && (
              <details className="group min-w-0 flex-1 basis-full rounded-md border border-line bg-paper/60 open:bg-paper">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
                  <span>Show solution</span>
                  <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="border-t border-line px-3.5 py-3 font-mono text-sm leading-relaxed text-ink">
                  {formatLine(line)}
                </p>
              </details>
            )}
            {puzzle.gameUrl && (
              <a
                href={puzzle.gameUrl}
                rel="noopener nofollow"
                target="_blank"
                className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
              >
                Source game on Lichess<span aria-hidden="true"> ↗</span>
              </a>
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted">Themes and solution unlock tomorrow at 00:00 UTC.</p>
        )}
      </div>
    </article>
  );
}
