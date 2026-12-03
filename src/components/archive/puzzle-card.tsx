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
  // Today's positions are only sent once the puzzle is opened in the player.
  const pos = puzzle.fen && puzzle.setup ? puzzlePosition(puzzle.fen, puzzle.setup) : null;
  const slot = SLOTS[puzzle.slot - 1] ?? SLOTS[puzzle.idx];
  const side = pos?.toMove === "black" ? "Black" : "White";
  const line =
    revealDetails && puzzle.solution && puzzle.fen && puzzle.setup
      ? solutionSan(puzzle.fen, puzzle.setup, puzzle.solution)
      : [];
  const opening = revealDetails ? openingName(puzzle.openingTags) : null;
  const n = puzzle.idx + 1;
  const onColour = slot.slot === 6 ? "text-on-lvl-6" : "text-[#14152b]";

  return (
    <article
      id={`puzzle-${n}`}
      aria-labelledby={`puzzle-${n}-title`}
      className="card flex scroll-mt-24 flex-col overflow-hidden"
    >
      <div
        className="flex items-center justify-between gap-3 border-b-2 border-edge px-4 py-2.5 sm:px-5"
        style={{ background: slot.color }}
      >
        <h3 id={`puzzle-${n}-title`} className={`flex items-baseline gap-2 ${onColour}`}>
          <span className="text-[0.8rem] font-bold">Puzzle {n}</span>
          <span className="font-display text-xl font-extrabold leading-tight">{slot.label}</span>
        </h3>
        <span className="tabular rounded-full border-2 border-edge bg-card px-2.5 py-0.5 font-mono text-xs font-bold text-ink">
          <span className="sr-only">Rating </span>
          {puzzle.rating}
        </span>
      </div>

      <div className="grid flex-1 gap-5 p-4 sm:grid-cols-[minmax(0,14rem)_1fr] sm:p-5">
        <div className="mx-auto w-full max-w-[18rem] sm:max-w-none">
          {pos ? (
            <StaticBoard
              fen={pos.fen}
              lastMove={pos.lastMove}
              accent={slot.color}
              label={`Puzzle ${n} position. ${describePosition(pos.fen)}`}
              className="shadow-[3px_3px_0_var(--edge)]"
            />
          ) : (
            <div className="grid aspect-square place-items-center rounded-2xl border-2 border-edge bg-paper-2 text-sm font-semibold text-muted">
              {puzzle.fen ? "Position unavailable" : "Revealed when you start"}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <p className={`flex items-center gap-2 text-sm ${pos ? "" : "hidden"}`}>
            <span
              aria-hidden="true"
              className={`size-4 shrink-0 rounded-full border-2 border-edge ${side === "White" ? "bg-white" : "bg-[#14152b]"}`}
            />
            <span className="font-display font-bold text-ink">{side} to move</span>
            {pos && <span className="text-muted">after {pos.setupSan}</span>}
          </p>

          {revealDetails && (
            <div className="mt-4">
              <ThemeChips themes={puzzle.themes} />
            </div>
          )}

          {(opening || (stat && stat.finished > 0)) && (
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              {opening && (
                <>
                  <dt className="label">Opening</dt>
                  <dd className="text-ink-2">{opening}</dd>
                </>
              )}
              {stat && stat.finished > 0 && (
                <>
                  <dt className="label">Solved</dt>
                  <dd className="text-ink-2">
                    <span className="tabular font-mono font-bold text-ink">{pct(stat.solved, stat.finished)}</span> of{" "}
                    <span className="tabular font-mono font-bold">{stat.finished.toLocaleString("en-US")}</span>
                    <span className="text-muted">
                      {" "}
                      · <span className="tabular font-mono">{pct(stat.clean, stat.finished)}</span> first try
                    </span>
                  </dd>
                  {stat.medianMs != null && (
                    <>
                      <dt className="label">Median</dt>
                      <dd className="tabular font-mono font-bold text-ink">{formatClock(stat.medianMs)}</dd>
                    </>
                  )}
                </>
              )}
            </dl>
          )}

          {revealDetails ? (
            <div className="mt-4 flex flex-wrap items-start gap-x-5 gap-y-3">
              {line.length > 0 && (
                <details className="group min-w-0 flex-1 basis-full overflow-hidden rounded-xl border-2 border-edge bg-card">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-paper-2 [&::-webkit-details-marker]:hidden">
                    <span>Show solution</span>
                    <span
                      aria-hidden="true"
                      className="grid size-6 place-items-center rounded-full border-2 border-edge bg-sun font-mono text-sm leading-none text-[#14152b] transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="border-t-2 border-edge bg-paper px-3.5 py-3 font-mono text-sm font-semibold leading-relaxed text-ink">
                    {formatLine(line)}
                  </p>
                </details>
              )}
              {puzzle.gameUrl && (
                <a href={puzzle.gameUrl} rel="noopener nofollow" target="_blank" className="link text-sm">
                  Source game on Lichess<span aria-hidden="true"> ↗</span>
                </a>
              )}
            </div>
          ) : (
            <p className="mt-4 rounded-xl bg-paper-2 px-3.5 py-2.5 text-sm font-semibold text-ink-2">
              Themes and solution unlock tomorrow at 00:00 UTC.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
