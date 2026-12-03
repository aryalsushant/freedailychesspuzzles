"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatClock } from "@/lib/date";
import { PENALTY, SLOTS } from "@/lib/site";
import { META_THEMES, themeLabel, themeSlug } from "@/lib/themes";
import type { Color } from "@/lib/chess-utils";
import type { DailySet, PuzzleInfo, PuzzleState } from "@/lib/types";
import { Clock } from "./clock";
import { BoardThemePicker } from "./board-theme-picker";
import { MoveInput } from "./move-input";
import { SoundToggle } from "./sound-toggle";

export type Phase = "loading" | "intro" | "play" | "busy" | "solved" | "failed" | "error";

export type Message =
  | { kind: "loading" }
  | { kind: "ready" }
  | { kind: "intro" }
  | { kind: "turn" }
  | { kind: "good" }
  | { kind: "wrong" }
  | { kind: "hint"; level: 1 | 2 }
  | { kind: "solved"; state: PuzzleState }
  | { kind: "failed"; state: PuzzleState }
  | { kind: "error"; text: string };

interface Props {
  set: DailySet;
  puzzle: PuzzleInfo;
  state: PuzzleState | undefined;
  mode: "live" | "practice";
  phase: Phase;
  message: Message;
  solverColor: Color;
  clockOffset: number;
  finishedBaseMs: number;
  hintLevel: 0 | 1 | 2;
  allFinished: boolean;
  slotLabel: string;
  moveCount: number;
  lastUci: string | null;
  onHint: () => void;
  onTypedMove: (text: string) => string | null;
  review: { ply: number; san: string[]; onStep: (ply: number) => void } | null;
  onReveal: () => void;
  onNext: () => void;
  onRetry: () => void;
  onResults: () => void;
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function PuzzlePanel(p: Props) {
  const { puzzle, state, phase, message, solverColor } = p;
  const finished = phase === "solved" || phase === "failed";
  const running = state && !state.finished ? state.openedAt : null;
  const puzzleMs = state?.finished ? (state.elapsedMs ?? 0) + state.penaltyMs : null;
  const slot = SLOTS[puzzle.slot - 1];

  return (
    <div className="flex flex-col gap-4">
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 pt-3 text-sm text-muted">
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ background: slot.color }} aria-hidden="true" />
            Puzzle {puzzle.idx + 1} of 6 · {p.slotLabel}
            {p.mode === "practice" && " · Practice"}
          </span>
          <span className="tabular" title="Puzzle rating">
            Rating {puzzle.rating}
          </span>
        </div>

        <div className="flex items-center gap-3 px-4 pb-4 pt-3">
          <span
            className={`size-7 shrink-0 rounded-full border border-line-2 ${solverColor === "white" ? "bg-white" : "bg-[#121213]"}`}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-tight text-ink">
              {finished ? "Puzzle complete" : `${cap(solverColor)} to move`}
            </h2>
            {!finished && (
              <p className="text-sm text-muted">
                {p.moveCount === 1 ? "Find the winning move." : `Find the best move. ${p.moveCount} moves to play.`}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 border-t border-line">
          <div className="border-r border-line px-4 py-3">
            <div className="label">This puzzle</div>
            {puzzleMs != null ? (
              <span className="tabular text-2xl font-semibold text-ink">{formatClock(puzzleMs)}</span>
            ) : (
              <Clock
                baseMs={0}
                since={running}
                offset={p.clockOffset}
                extraMs={state?.penaltyMs ?? 0}
                className="text-2xl font-semibold text-ink"
              />
            )}
            {state && state.penaltyMs > 0 && (
              <div className="tabular text-xs text-bad">+{Math.round(state.penaltyMs / 1000)}s penalty</div>
            )}
          </div>
          <div className="px-4 py-3">
            <div className="label">Total</div>
            <Clock
              baseMs={p.finishedBaseMs + (puzzleMs ?? 0)}
              since={running}
              offset={p.clockOffset}
              extraMs={running ? (state?.penaltyMs ?? 0) : 0}
              className="text-2xl font-semibold text-ink"
            />
          </div>
        </div>
      </div>

      <Feedback message={message} onRetry={p.onRetry} />

      <Actions {...p} finished={finished} />

      {!finished && <MoveInput disabled={phase !== "play"} onSubmit={p.onTypedMove} />}

      {finished && p.review && <ReviewBar {...p.review} />}

      {finished && (
        <div>
          <div className="label mb-2">Themes</div>
          <div className="flex flex-wrap gap-1.5">
            {(state?.themes ?? puzzle.themes)
              .filter((t) => !META_THEMES.has(t))
              .slice(0, 6)
              .map((t) => (
                <Link key={t} href={`/themes/${themeSlug(t)}`} className="chip">
                  {themeLabel(t)}
                </Link>
              ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2.5 text-xs text-muted">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span>Board</span>
            <BoardThemePicker />
          </div>
          <SoundToggle />
        </div>
        <p className="hidden sm:block">
          {finished ? (
            <>
              <Kbd>←</Kbd> <Kbd>→</Kbd> step through · <Kbd>N</Kbd> next
            </>
          ) : (
            <>
              <Kbd>H</Kbd> hint · right-click draws
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/** Step through the whole line: the opponent's setup move, then the solution. */
function ReviewBar({ ply, san, onStep }: { ply: number; san: string[]; onStep: (ply: number) => void }) {
  const total = san.length;
  const current = ply > 0 ? san[ply - 1] : null;
  const moveNo = (k: number) => (k === 1 ? "Setup" : `${Math.ceil((k - 1) / 2)}.`);
  const btn = "btn btn-sm btn-secondary w-10 px-0";
  return (
    <div className="card flex items-center gap-2 p-2" role="group" aria-label="Step through the solution">
      <button type="button" className={btn} onClick={() => onStep(0)} disabled={ply === 0} aria-label="Start position">
        <Chevron double flip />
      </button>
      <button type="button" className={btn} onClick={() => onStep(ply - 1)} disabled={ply === 0} aria-label="Previous move">
        <Chevron flip />
      </button>
      <div className="min-w-0 flex-1 text-center" aria-live="polite">
        <div className="tabular text-base font-semibold text-ink">
          {current ? (
            <>
              <span className="text-muted">{moveNo(ply)}</span> {current}
            </>
          ) : (
            "Start"
          )}
        </div>
        <div className="tabular text-xs text-muted">
          {ply} / {total}
        </div>
      </div>
      <button type="button" className={btn} onClick={() => onStep(ply + 1)} disabled={ply === total} aria-label="Next move">
        <Chevron />
      </button>
      <button type="button" className={btn} onClick={() => onStep(total)} disabled={ply === total} aria-label="Final position">
        <Chevron double />
      </button>
    </div>
  );
}

function Chevron({ double, flip }: { double?: boolean; flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`size-4 ${flip ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {double ? <path d="M6 6l6 6-6 6M13 6l6 6-6 6" /> : <path d="M9 6l6 6-6 6" />}
    </svg>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-line-2 px-1.5 text-[0.7rem] text-ink">{children}</kbd>;
}

const toast = "flex min-h-[3.25rem] items-center gap-2.5 rounded-lg border border-line bg-card px-4 py-3 text-[0.95rem]";

function Feedback({ message, onRetry }: { message: Message; onRetry: () => void }) {
  switch (message.kind) {
    case "loading":
      return (
        <div className={`${toast} text-muted`} aria-live="polite">
          <span className="size-4 animate-spin rounded-full border-2 border-line border-t-ink" />
          Loading
        </div>
      );
    case "ready":
      return (
        <div className={`${toast} text-ink-2`} aria-live="polite">
          The clock starts when you press Play.
        </div>
      );
    case "intro":
      return (
        <div className={`${toast} text-ink-2`} aria-live="polite">
          Your opponent moves first.
        </div>
      );
    case "turn":
      return (
        <div className={`${toast} text-ink`} aria-live="polite">
          Your turn. Click or drag a piece.
        </div>
      );
    case "good":
      return (
        <div className={`${toast} text-good`} aria-live="polite">
          <Icon kind="good" /> <span className="font-semibold">Correct. Keep going.</span>
        </div>
      );
    case "wrong":
      return (
        <div className={`${toast} text-bad`} aria-live="assertive">
          <Icon kind="bad" />
          <span className="font-semibold">Wrong move. Try again.</span>
          <span className="tabular ml-auto text-sm">+{PENALTY.mistake / 1000}s</span>
        </div>
      );
    case "hint":
      return (
        <div className={`${toast} text-ink`} aria-live="polite">
          <Icon kind="hint" />
          <span>{message.level === 1 ? "Move the highlighted piece." : "The arrow shows the move."}</span>
          <span className="tabular ml-auto text-sm text-muted">+{PENALTY.hint / 1000}s</span>
        </div>
      );
    case "solved": {
      const s = message.state;
      return (
        <div className={`${toast} text-good`} aria-live="polite">
          <Icon kind="good" />
          <span className="font-semibold">Solved</span>
          <span className="tabular ml-auto text-sm text-ink">
            {formatClock(s.elapsedMs)}
            {s.penaltyMs > 0 && ` +${Math.round(s.penaltyMs / 1000)}s`}
          </span>
        </div>
      );
    }
    case "failed":
      return (
        <div className={`${toast} text-ink`} aria-live="polite">
          <Icon kind="eye" />
          <span className="font-semibold">Solution shown</span>
        </div>
      );
    case "error":
      return (
        <div className={`${toast} text-bad`} role="alert">
          <span className="min-w-0 flex-1">Couldn&apos;t reach the server: {message.text}</span>
          <button type="button" onClick={onRetry} className="btn btn-sm btn-secondary">
            Retry
          </button>
        </div>
      );
  }
}

function Icon({ kind }: { kind: "good" | "bad" | "hint" | "eye" }) {
  const paths = {
    good: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    bad: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
    hint: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />,
    eye: (
      <>
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[kind]}
    </svg>
  );
}

function Actions(p: Props & { finished: boolean }) {
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 4000);
    return () => clearTimeout(t);
  }, [confirming]);
  const playable = p.phase === "play";

  if (p.finished) {
    return p.allFinished ? (
      <button type="button" onClick={p.onResults} className="btn btn-primary w-full">
        See results
      </button>
    ) : (
      <button type="button" onClick={p.onNext} className="btn btn-primary w-full" autoFocus>
        Next puzzle
      </button>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <button type="button" onClick={p.onHint} disabled={!playable || p.hintLevel === 2} className="btn btn-secondary">
        {p.hintLevel === 0 ? "Hint" : p.hintLevel === 1 ? "Show move" : "Hint used"}
        <span className="tabular text-xs text-muted">+{PENALTY.hint / 1000}s</span>
      </button>
      <button
        type="button"
        onClick={() => {
          if (confirming) {
            setConfirming(false);
            p.onReveal();
          } else setConfirming(true);
        }}
        disabled={!playable}
        className={`btn ${confirming ? "border-bad bg-bad text-bad-ink" : "btn-secondary"}`}
      >
        {confirming ? "Show it?" : "Solution"}
        <span className={`tabular text-xs ${confirming ? "text-bad-ink" : "text-muted"}`}>
          +{PENALTY.reveal / 1000}s
        </span>
      </button>
    </div>
  );
}
