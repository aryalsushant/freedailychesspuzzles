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

  return (
    <article
      id={`puzzle-${n}`}
      aria-labelledby={`puzzle-${n}-title`}
      className="card flex scroll-mt-24 flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 border-b-[3px] border-ui bg-[#3d4047] px-4 py-2 sm:px-5">
        <h3 id={`puzzle-${n}-title`} className="font-display flex items-center gap-2.5 text-lg tracking-wide text-white">
          <span
            className="grid size-7 place-items-center rounded-md border-2 border-ui text-sm text-ui"
            style={{ background: slot.color }}
            aria-hidden="true"
          >
            {n}
          </span>
          <span className="sr-only">{n}. </span>
          {slot.label}
        </h3>
        <span className="font-display tabular text-base text-white/80">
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
              className=""
            />
          ) : (
            <div className="well grid aspect-square place-items-center text-sm font-semibold text-muted">
              {puzzle.fen ? "No position" : "Hidden until you play"}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <p className={`flex items-center gap-2 text-sm ${pos ? "" : "hidden"}`}>
            <span
              aria-hidden="true"
              className={`size-4 shrink-0 rounded-full border border-line ${side === "White" ? "bg-white" : "bg-[#14152b]"}`}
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
                    <span className="tabular font-bold text-ink">{pct(stat.solved, stat.finished)}</span> of{" "}
                    <span className="tabular font-bold">{stat.finished.toLocaleString("en-US")}</span>
                    <span className="text-muted">
                      {" "}
                      (<span className="tabular">{pct(stat.clean, stat.finished)}</span> first try)
                    </span>
                  </dd>
                  {stat.medianMs != null && (
                    <>
                      <dt className="label">Median</dt>
                      <dd className="tabular font-bold text-ink">{formatClock(stat.medianMs)}</dd>
                    </>
                  )}
                </>
              )}
            </dl>
          )}

          {revealDetails ? (
            <div className="mt-4 flex flex-wrap items-start gap-x-5 gap-y-3">
              {line.length > 0 && (
                <details className="well group min-w-0 flex-1 basis-full overflow-hidden">
                  <summary className="font-display flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-base tracking-wide text-ink [&::-webkit-details-marker]:hidden">
                    <span>Solution</span>
                    <span
                      aria-hidden="true"
                      className="grid size-7 place-items-center rounded-full border-2 border-ui bg-card text-ui shadow-[0_2px_0_var(--ui)] transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="border-t-2 border-ui-inner px-3.5 py-3 text-sm font-semibold leading-relaxed text-ink">
                    {formatLine(line)}
                  </p>
                </details>
              )}
              {puzzle.gameUrl && (
                <a href={puzzle.gameUrl} rel="noopener nofollow" target="_blank" className="link text-sm">
                  Game on Lichess<span aria-hidden="true"> ↗</span>
                </a>
              )}
            </div>
          ) : (
            <p className="well mt-4 px-3.5 py-2.5 text-sm font-semibold text-ink-2">
              Solution opens tomorrow at 00:00 UTC.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
