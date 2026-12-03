"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatClock } from "@/lib/date";
import { PENALTY } from "@/lib/site";
import { themeLabel, themeSlug } from "@/lib/themes";
import type { Color } from "@/lib/chess-utils";
import type { DailySet, PuzzleInfo, PuzzleState } from "@/lib/types";
import { Clock } from "./clock";
import { SoundToggle } from "./sound-toggle";

export type Phase = "loading" | "intro" | "play" | "busy" | "solved" | "failed" | "error";

export type Message =
  | { kind: "loading" }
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

  return (
    <div className="flex flex-col gap-5">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Puzzle {puzzle.idx + 1} of 6
          {p.mode === "practice" && <span className="ml-2 rounded-sm bg-paper-2 px-1.5 py-0.5 text-ink-2">Practice</span>}
        </p>
        <div className="mt-1.5 flex items-baseline justify-between gap-3">
          <h2 className="font-display text-[1.6rem] leading-none tracking-tight text-ink">{p.slotLabel}</h2>
          <span className="tabular rounded-md border border-line px-2 py-0.5 font-mono text-xs text-ink-2" title="Puzzle rating">
            {puzzle.rating}
          </span>
        </div>
      </header>

      <ToMove color={solverColor} moves={p.moveCount} finished={finished} />

      <Feedback message={message} onRetry={p.onRetry} />

      <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-line bg-card">
        <div className="border-r border-line px-4 py-3">
          <div className="text-[11px] uppercase tracking-[0.12em] text-muted">This puzzle</div>
          {puzzleMs != null ? (
            <span className="tabular font-mono text-xl text-ink">{formatClock(puzzleMs)}</span>
          ) : (
            <Clock
              baseMs={0}
              since={running}
              offset={p.clockOffset}
              extraMs={state?.penaltyMs ?? 0}
              className="text-xl text-ink"
            />
          )}
          {state && state.penaltyMs > 0 && (
            <div className="tabular mt-0.5 text-xs text-bad">+{Math.round(state.penaltyMs / 1000)}s penalty</div>
          )}
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] uppercase tracking-[0.12em] text-muted">Total</div>
          <Clock
            baseMs={p.finishedBaseMs + (puzzleMs ?? 0)}
            since={running}
            offset={p.clockOffset}
            extraMs={running ? (state?.penaltyMs ?? 0) : 0}
            className="text-xl text-ink"
          />
        </div>
      </div>

      <Actions {...p} finished={finished} />

      {finished && (
        <div className="animate-rise rounded-lg border border-line px-4 py-3 text-sm">
          <div className="text-[11px] uppercase tracking-[0.12em] text-muted">Themes</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {puzzle.themes
              .filter((t) => !["short", "long", "oneMove", "master", "masterVsMaster", "superGM"].includes(t))
              .slice(0, 6)
              .map((t) => (
                <Link
                  key={t}
                  href={`/themes/${themeSlug(t)}`}
                  className="rounded-full border border-line px-2.5 py-0.5 text-xs text-ink-2 hover:border-ink hover:text-ink"
                >
                  {themeLabel(t)}
                </Link>
              ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          <kbd className="rounded border border-line px-1 font-mono">H</kbd> hint ·{" "}
          <kbd className="rounded border border-line px-1 font-mono">→</kbd> next · right-click to draw
        </span>
        <SoundToggle />
      </div>
    </div>
  );
}

function ToMove({ color, moves, finished }: { color: Color; moves: number; finished: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line bg-card px-4 py-3 shadow-card">
      <span
        className={`size-7 shrink-0 rounded-full border ${color === "white" ? "border-line-2 bg-[#f7f4ec]" : "border-[#111] bg-[#22201c]"}`}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <div className="font-medium text-ink">{cap(color)} to move</div>
        <div className="text-sm text-muted">
          {finished ? "Puzzle over" : moves === 1 ? "Find the winning move" : `Find the best line · ${moves} moves`}
        </div>
      </div>
    </div>
  );
}

function Feedback({ message, onRetry }: { message: Message; onRetry: () => void }) {
  const base = "flex min-h-[3.25rem] items-center gap-3 rounded-lg px-4 py-3 text-sm";
  switch (message.kind) {
    case "loading":
      return (
        <div className={`${base} text-muted`} aria-live="polite">
          <span className="size-4 animate-spin rounded-full border-2 border-line-2 border-t-ink" />
          Setting up the board…
        </div>
      );
    case "intro":
      return (
        <div className={`${base} text-muted`} aria-live="polite">
          Watch your opponent&apos;s move…
        </div>
      );
    case "turn":
      return (
        <div className={`${base} text-ink-2`} aria-live="polite">
          Your turn. Click or drag a piece.
        </div>
      );
    case "good":
      return (
        <div className={`${base} animate-rise bg-good/10 text-good`} aria-live="polite">
          <Icon kind="good" /> <span className="font-medium">Best move! Keep going…</span>
        </div>
      );
    case "wrong":
      return (
        <div className={`${base} animate-rise bg-bad/10 text-bad`} aria-live="assertive">
          <Icon kind="bad" />
          <span>
            <span className="font-medium">That&apos;s not it.</span> Try again.{" "}
            <span className="tabular opacity-80">+{PENALTY.mistake / 1000}s</span>
          </span>
        </div>
      );
    case "hint":
      return (
        <div className={`${base} animate-rise bg-[rgba(64,132,214,0.12)] text-[#2f6fb5] dark:text-[#7fb0ea]`} aria-live="polite">
          <Icon kind="hint" />
          <span>
            {message.level === 1 ? "Move the highlighted piece." : "Play the move shown by the arrow."}{" "}
            <span className="tabular opacity-80">+{PENALTY.hint / 1000}s</span>
          </span>
        </div>
      );
    case "solved": {
      const s = message.state;
      const clean = s.mistakes === 0 && s.hints === 0;
      return (
        <div className={`${base} animate-rise bg-good/10 text-good`} aria-live="polite">
          <Icon kind="good" />
          <span>
            <span className="font-medium">{clean ? "Solved, flawless." : "Solved!"}</span>{" "}
            <span className="tabular text-ink-2">{formatClock(s.elapsedMs)}</span>
            {s.penaltyMs > 0 && <span className="tabular text-bad"> +{Math.round(s.penaltyMs / 1000)}s</span>}
          </span>
        </div>
      );
    }
    case "failed":
      return (
        <div className={`${base} animate-rise bg-paper-2 text-ink-2`} aria-live="polite">
          <Icon kind="eye" />
          <span>
            <span className="font-medium text-ink">Solution shown.</span> Study the line on the board.
          </span>
        </div>
      );
    case "error":
      return (
        <div className={`${base} bg-bad/10 text-bad`} role="alert">
          <span className="min-w-0 flex-1">Something went wrong: {message.text}</span>
          <button type="button" onClick={onRetry} className="shrink-0 rounded-md border border-bad/40 px-2 py-1 text-xs font-medium">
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
    return (
      <div className="flex gap-2">
        {p.allFinished ? (
          <button type="button" onClick={p.onResults} className={primaryBtn}>
            See results
          </button>
        ) : (
          <button type="button" onClick={p.onNext} className={primaryBtn} autoFocus>
            Next puzzle
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" onClick={p.onHint} disabled={!playable || p.hintLevel === 2} className={secondaryBtn}>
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
        className={`${secondaryBtn} ${confirming ? "border-bad text-bad" : ""}`}
      >
        {confirming ? "Give up?" : "Solution"}
        <span className="tabular text-xs text-muted">+{PENALTY.reveal / 1000}s</span>
      </button>
    </div>
  );
}

const primaryBtn =
  "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-paper transition-transform hover:-translate-y-px active:translate-y-0";
const secondaryBtn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-line-2 bg-card px-3 text-sm font-medium text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line-2";
