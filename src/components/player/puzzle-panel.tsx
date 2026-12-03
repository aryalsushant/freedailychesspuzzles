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
      <div className="panel px-4 pb-4 pt-9 sm:px-5">
        <h2 className="plaque">
          Puzzle {puzzle.idx + 1}/6
          {p.mode === "practice" && <span className="text-sm opacity-80">Practice</span>}
        </h2>

        <div className="flex items-center gap-3">
          <span
            className={`size-9 shrink-0 rounded-full border-[2.5px] border-ui shadow-[inset_0_-3px_0_rgb(0_0_0/0.18),0_2px_0_var(--ui)] ${
              solverColor === "white" ? "bg-white" : "bg-[#2c2e33]"
            }`}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="font-display text-2xl leading-none text-ink">
              {finished ? "Done" : `${cap(solverColor)} to move`}
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full border-[1.5px] border-ui" style={{ background: slot.color }} aria-hidden="true" />
                {p.slotLabel}
              </span>
              <span className="tabular" title="Puzzle rating">
                Rated {puzzle.rating}
              </span>
              {!finished && <span className="tabular">{p.moveCount === 1 ? "1 move" : `${p.moveCount} moves`}</span>}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="well px-3 py-2">
            <div className="label">This puzzle</div>
            {puzzleMs != null ? (
              <span className="font-display tabular text-3xl text-ink">{formatClock(puzzleMs)}</span>
            ) : (
              <Clock
                baseMs={0}
                since={running}
                offset={p.clockOffset}
                extraMs={state?.penaltyMs ?? 0}
                className="font-display text-3xl text-ink"
              />
            )}
            {state && state.penaltyMs > 0 && (
              <div className="tabular text-xs font-semibold text-bad">+{Math.round(state.penaltyMs / 1000)}s</div>
            )}
          </div>
          <div className="well px-3 py-2">
            <div className="label">Total</div>
            <Clock
              baseMs={p.finishedBaseMs + (puzzleMs ?? 0)}
              since={running}
              offset={p.clockOffset}
              extraMs={running ? (state?.penaltyMs ?? 0) : 0}
              className="font-display text-3xl text-ink"
            />
          </div>
        </div>

        <div className="mt-3">
          <Feedback message={message} onRetry={p.onRetry} />
        </div>
      </div>

      {/* on phones the buttons sit right under the board, so Next is never below the fold */}
      <div className="order-first lg:order-none">
        <Actions {...p} finished={finished} />
      </div>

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

      <div className="flex items-center justify-between gap-2">
        <BoardThemePicker />
        <div className="flex items-center gap-4">
          <p className="hidden items-center gap-3 text-xs text-muted sm:flex">
            {finished ? (
              <>
                <span>
                  <Kbd>←</Kbd> <Kbd>→</Kbd> Step
                </span>
                <span>
                  <Kbd>N</Kbd> Next
                </span>
              </>
            ) : (
              <span>
                <Kbd>H</Kbd> Hint
              </span>
            )}
          </p>
          <SoundToggle />
        </div>
      </div>
    </div>
  );
}

/** Step through the whole line: the opponent's setup move, then the solution. */
function ReviewBar({ ply, san, onStep }: { ply: number; san: string[]; onStep: (ply: number) => void }) {
  const total = san.length;
  const current = ply > 0 ? san[ply - 1] : null;
  const moveNo = (k: number) => (k === 1 ? "Setup" : `${Math.ceil((k - 1) / 2)}.`);
  return (
    <div className="card flex items-center gap-2 px-3 py-3" role="group" aria-label="Step through the solution">
      <button type="button" className="ibtn ibtn-sm" onClick={() => onStep(0)} disabled={ply === 0} aria-label="Start position">
        <Chevron double flip />
      </button>
      <button type="button" className="ibtn" onClick={() => onStep(ply - 1)} disabled={ply === 0} aria-label="Previous move">
        <Chevron flip />
      </button>
      <div className="well min-w-0 flex-1 py-1 text-center" aria-live="polite">
        <div className="font-display tabular text-xl text-ink">
          {current ? (
            <>
              <span className="text-muted">{moveNo(ply)}</span> {current}
            </>
          ) : (
            "Start"
          )}
        </div>
        <div className="tabular text-xs text-muted">
          {ply}/{total}
        </div>
      </div>
      <button type="button" className="ibtn" onClick={() => onStep(ply + 1)} disabled={ply === total} aria-label="Next move">
        <Chevron />
      </button>
      <button type="button" className="ibtn ibtn-sm" onClick={() => onStep(total)} disabled={ply === total} aria-label="Final position">
        <Chevron double />
      </button>
    </div>
  );
}

function Chevron({ double, flip }: { double?: boolean; flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`size-4 ${flip ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {double ? <path d="M6 6l6 6-6 6M13 6l6 6-6 6" /> : <path d="M9 6l6 6-6 6" />}
    </svg>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="font-display inline-grid min-w-6 place-items-center rounded-md border-2 border-ui bg-card px-1 text-[0.75rem] text-ink shadow-[0_2px_0_var(--ui)]">
      {children}
    </kbd>
  );
}

/** Status banner under the clocks. Colour carries the result; the words stay short. */
const BANNER = {
  plain: "bg-well text-ink",
  good: "bg-good text-white",
  bad: "bg-bad text-white",
  gold: "bg-warn text-ui",
  grey: "bg-[#3d4047] text-white",
} as const;

function Banner({
  tone,
  live = "polite",
  children,
}: {
  tone: keyof typeof BANNER;
  live?: "polite" | "assertive";
  children: React.ReactNode;
}) {
  return (
    <div
      className={`font-display flex min-h-12 items-center gap-2.5 rounded-xl border-[2.5px] border-ui px-3.5 text-lg tracking-wide ${BANNER[tone]} ${
        tone === "plain" ? "" : "shadow-[inset_0_2px_0_rgb(255_255_255/0.3)] [text-shadow:0_1.5px_0_rgb(0_0_0/0.2)]"
      }`}
      aria-live={live}
    >
      {children}
    </div>
  );
}

function Feedback({ message, onRetry }: { message: Message; onRetry: () => void }) {
  switch (message.kind) {
    case "loading":
      return (
        <Banner tone="plain">
          <span className="size-4 animate-spin rounded-full border-[2.5px] border-line border-t-ui" />
          Loading
        </Banner>
      );
    case "ready":
      return <Banner tone="plain">Press Play</Banner>;
    case "intro":
      return <Banner tone="plain">Opponent moves</Banner>;
    case "turn":
      return <Banner tone="plain">Your move</Banner>;
    case "good":
      return (
        <Banner tone="good">
          <Icon kind="good" /> Good move
        </Banner>
      );
    case "wrong":
      return (
        <Banner tone="bad" live="assertive">
          <Icon kind="bad" /> Wrong move
          <span className="tabular ml-auto">+{PENALTY.mistake / 1000}s</span>
        </Banner>
      );
    case "hint":
      return (
        <Banner tone="gold">
          <Icon kind="hint" />
          {message.level === 1 ? "Move this piece" : "Play the arrow"}
          <span className="tabular ml-auto">+{PENALTY.hint / 1000}s</span>
        </Banner>
      );
    case "solved": {
      const s = message.state;
      return (
        <Banner tone="good">
          <Icon kind="good" /> Solved
          <span className="tabular ml-auto">
            {formatClock(s.elapsedMs)}
            {s.penaltyMs > 0 && ` +${Math.round(s.penaltyMs / 1000)}s`}
          </span>
        </Banner>
      );
    }
    case "failed":
      return (
        <Banner tone="grey">
          <Icon kind="eye" /> Solution shown
        </Banner>
      );
    case "error":
      return (
        <div role="alert" className="flex items-center gap-2.5 rounded-xl border-[2.5px] border-ui bg-well px-3.5 py-2">
          <span className="min-w-0 flex-1 text-sm text-bad">No connection ({message.text})</span>
          <button type="button" onClick={onRetry} className="btn btn-sm">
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
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[kind]}
    </svg>
  );
}

function Cost({ s }: { s: number }) {
  return (
    <span className="tabular rounded-md bg-black/20 px-1.5 py-0.5 font-sans text-xs font-bold normal-case tracking-normal [text-shadow:none]">
      +{s}s
    </span>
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
      <button type="button" onClick={p.onResults} className="btn btn-go h-14 w-full text-xl">
        See results
      </button>
    ) : (
      <button type="button" onClick={p.onNext} className="btn btn-go h-14 w-full text-xl" autoFocus>
        Next puzzle
        <Chevron />
      </button>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <button type="button" onClick={p.onHint} disabled={!playable || p.hintLevel === 2} className="btn btn-gold px-3">
        {p.hintLevel === 0 ? "Hint" : p.hintLevel === 1 ? "Show move" : "Hint used"}
        <Cost s={PENALTY.hint / 1000} />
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
        className="btn btn-danger px-3"
      >
        {confirming ? "Show it?" : "Solution"}
        <Cost s={PENALTY.reveal / 1000} />
      </button>
    </div>
  );
}
