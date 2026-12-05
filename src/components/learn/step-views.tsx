"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Square } from "chess.js";
import { Board, type BadgeKind } from "@/components/board/board";
import { MoveInput } from "@/components/player/move-input";
import { parseSquare, parseTypedMove } from "@/lib/typed-move";
import { spokenSan } from "@/lib/spoken-move";
import { play as sfx, type Sfx } from "@/lib/sound";
import type { PieceRole } from "@/lib/chess-utils";
import { botMove } from "@/lib/learn/bot";
import { dests, load, play, playUci, put, squaresOf, turn, type Played } from "@/lib/learn/rules";
import { checkMove, playOutcome, starsHint, starsMove, starsPar, starsStart, type Outcome } from "@/lib/learn/steps";
import type {
  BoardDecor, ChoiceStep, InfoStep, MoveStep, PlaceStep, PlayStep, Side, StarsStep, TapStep,
} from "@/lib/learn/types";

/** What a step tells the player shell. */
export interface StepApi {
  /** The step is passed. `note` shows in the feedback bar. */
  done: (note?: string) => void;
  /** A wrong answer. `note` explains; `retry` shows a Try again button that remounts the step. */
  wrong: (note?: string, opts?: { retry?: boolean }) => void;
  /** Number of mistakes on this step, so views can offer help after a few. */
  misses: number;
}

const EMPTY_DESTS = new Map<Square, Square[]>();

/**
 * Keyboard answers for board steps, folded away so it doesn't distract people
 * using the board, but always there for keyboard and screen-reader players.
 */
function Keys({ children }: { children: React.ReactNode }) {
  return (
    <details className="mt-5 text-sm">
      <summary className="cursor-pointer font-semibold text-muted hover:text-ink">Use the keyboard</summary>
      <div className="mt-2">{children}</div>
    </details>
  );
}

function SquareKeys({ disabled, onSquare }: { disabled: boolean; onSquare: (sq: Square) => void }) {
  return (
    <Keys>
      <MoveInput
        id="square-input"
        label="Type a square"
        placeholder="e.g. e4"
        button="Pick"
        disabled={disabled}
        onSubmit={(text) => {
          const sq = parseSquare(text);
          if (!sq) return "Type a square like e4: a letter from a to h, then a number from 1 to 8.";
          onSquare(sq);
          return null;
        }}
      />
    </Keys>
  );
}

function MoveKeys({
  fen,
  disabled,
  onMove,
}: {
  fen: string;
  disabled: boolean;
  onMove: (from: Square, to: Square, promotion?: PieceRole) => void;
}) {
  return (
    <Keys>
      <MoveInput
        id="lesson-move-input"
        label="Type a move"
        placeholder="e.g. e2e4 or Nf3"
        disabled={disabled}
        onSubmit={(text) => {
          const m = parseTypedMove(() => load(fen), text);
          if (!m) return `"${text}" isn't a legal move here. Try the start and end squares, like e2e4.`;
          onMove(m.from, m.to, m.promotion);
          return null;
        }}
      />
    </Keys>
  );
}

export function soundFor(p: Played): Sfx {
  if (p.mate) return "complete";
  if (p.check) return "check";
  if (p.move.promotion) return "promote";
  if (p.move.flags.includes("k") || p.move.flags.includes("q")) return "castle";
  if (p.move.captured) return "capture";
  return "move";
}

function kingInCheck(fen: string): Square | null {
  const c = load(fen);
  if (!c.inCheck()) return null;
  return squaresOf(fen, c.turn(), "k")[0] ?? null;
}

function BoardFrame({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-[min(100%,34rem,calc(100dvh-18rem))] min-w-[17rem]">{children}</div>;
}

function decor(step: BoardDecor) {
  return {
    orientation: step.flip ? ("black" as const) : ("white" as const),
    highlights: step.highlights,
    arrows: step.arrows,
  };
}

/** The text block shared by every step. */
export function StepText({ title, text, children }: { title?: string; text: string; children?: React.ReactNode }) {
  return (
    <div>
      {title && <h2 className="font-display text-2xl leading-tight text-ink">{title}</h2>}
      <p className={`text-[1.15rem] leading-relaxed text-ink ${title ? "mt-2" : ""}`}>{text}</p>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------

export function infoView(step: InfoStep) {
  return {
    board: step.fen ? (
      <BoardFrame>
        <Board fen={step.fen} movable={null} dests={EMPTY_DESTS} check={kingInCheck(step.fen)} {...decor(step)} />
      </BoardFrame>
    ) : null,
    text: <StepText title={step.title} text={step.text} />,
  };
}

// ---------------------------------------------------------------------------

export function useTap(step: TapStep, api: StepApi) {
  const [found, setFound] = useState<Square[]>([]);
  const [miss, setMiss] = useState<{ sq: Square; key: number } | null>(null);
  const finished = found.length === step.answer.length;

  useEffect(() => {
    if (!miss) return;
    const t = setTimeout(() => setMiss(null), 650);
    return () => clearTimeout(t);
  }, [miss]);

  const onSquareClick = (sq: Square) => {
    if (finished) return;
    if (found.includes(sq)) return;
    if (step.answer.includes(sq)) {
      const next = [...found, sq];
      setFound(next);
      sfx(next.length === step.answer.length ? "correct" : "select");
      if (next.length === step.answer.length) api.done(step.done);
    } else {
      sfx("illegal");
      setMiss({ sq, key: Date.now() });
      api.wrong(undefined);
    }
  };

  const showMe = api.misses >= 3 && !finished;
  const marks: { square: Square; kind: BadgeKind }[] = [
    ...found.map((square) => ({ square, kind: "good" as const })),
    ...(miss ? [{ square: miss.sq, kind: "bad" as const }] : []),
  ];
  const left = step.answer.length - found.length;

  return {
    board: (
      <BoardFrame>
        <Board
          fen={step.fen ?? "8/8/8/8/8/8/8/8 w - - 0 1"}
          movable={null}
          dests={EMPTY_DESTS}
          onSquareClick={onSquareClick}
          marks={marks}
          check={step.fen ? kingInCheck(step.fen) : null}
          {...decor(step)}
          highlights={showMe ? step.answer.filter((s) => !found.includes(s)) : step.highlights}
        />
      </BoardFrame>
    ),
    text: (
      <StepText text={step.text}>
        {step.answer.length > 1 && (
          <p className="label mt-3" aria-live="polite">
            {left > 0 ? `${left} to go` : "All found"}
          </p>
        )}
        <SquareKeys disabled={finished} onSquare={onSquareClick} />
      </StepText>
    ),
  };
}

// ---------------------------------------------------------------------------

export function useChoice(step: ChoiceStep, api: StepApi) {
  const [picked, setPicked] = useState<number[]>([]);
  const right = picked.includes(step.answer);

  const pick = (i: number) => {
    if (right || picked.includes(i)) return;
    setPicked((p) => [...p, i]);
    if (i === step.answer) {
      sfx("correct");
      api.done(step.explain);
    } else {
      sfx("wrong");
      api.wrong("Not that one. Try again.");
    }
  };
  const pickRef = useRef(pick);
  useEffect(() => {
    pickRef.current = pick;
  });

  // number keys pick an answer, as the numbers on the buttons suggest
  const count = step.options.length;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= count) {
        e.preventDefault();
        pickRef.current(n - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count]);
  return {
    board: step.fen ? (
      <BoardFrame>
        <Board fen={step.fen} movable={null} dests={EMPTY_DESTS} check={kingInCheck(step.fen)} {...decor(step)} />
      </BoardFrame>
    ) : null,
    text: (
      <StepText text={step.text}>
        <div className="mt-5 grid gap-2.5">
          {step.options.map((o, i) => {
            const isPicked = picked.includes(i);
            const tone = isPicked ? (i === step.answer ? "btn-go" : "btn-danger") : "";
            return (
              <button
                key={o}
                type="button"
                disabled={right || isPicked}
                onClick={() => pick(i)}
                aria-keyshortcuts={String(i + 1)}
                className={`btn w-full justify-start !normal-case !tracking-normal ${tone} disabled:!opacity-100 disabled:!filter-none`}
              >
                <span className="font-display grid size-7 shrink-0 place-items-center rounded-md border-2 border-current text-sm">
                  {i + 1}
                </span>
                <span className="truncate text-left">{o}</span>
              </button>
            );
          })}
        </div>
      </StepText>
    ),
  };
}

// ---------------------------------------------------------------------------

export function usePlace(step: PlaceStep, api: StepApi) {
  const [placed, setPlaced] = useState<Square[]>([]);
  const [miss, setMiss] = useState<{ sq: Square; key: number } | null>(null);
  const fen = useMemo(() => placed.reduce((f, s) => put(f, step.piece, s), step.fen), [placed, step]);
  const finished = placed.length === step.squares.length;

  useEffect(() => {
    if (!miss) return;
    const t = setTimeout(() => setMiss(null), 650);
    return () => clearTimeout(t);
  }, [miss]);

  const onSquareClick = (sq: Square) => {
    if (finished || placed.includes(sq)) return;
    if (step.squares.includes(sq)) {
      const next = [...placed, sq];
      setPlaced(next);
      sfx("move");
      if (next.length === step.squares.length) api.done();
    } else {
      sfx("illegal");
      setMiss({ sq, key: Date.now() });
      api.wrong();
    }
  };

  const color = step.piece === step.piece.toUpperCase() ? "w" : "b";
  const showMe = api.misses >= 3 && !finished;
  return {
    board: (
      <BoardFrame>
        <Board
          fen={fen}
          orientation="white"
          movable={null}
          dests={EMPTY_DESTS}
          onSquareClick={onSquareClick}
          marks={miss ? [{ square: miss.sq, kind: "bad" }] : []}
          highlights={showMe ? step.squares.filter((s) => !placed.includes(s)) : undefined}
          animationMs={0}
        />
      </BoardFrame>
    ),
    text: (
      <StepText text={step.text}>
        <div className="well mt-4 flex items-center gap-3 px-3 py-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/pieces/${color}${step.piece.toUpperCase()}.svg`} alt="" className="size-12" />
          <span className="font-display tabular text-lg text-ink">
            {placed.length} / {step.squares.length} placed
          </span>
        </div>
        <SquareKeys disabled={finished} onSquare={onSquareClick} />
      </StepText>
    ),
  };
}

// ---------------------------------------------------------------------------

export function useStars(step: StarsStep, api: StepApi) {
  const [state, setState] = useState(() => starsStart(step));
  const [last, setLast] = useState<[Square, Square] | null>(null);
  const [shake, setShake] = useState(0);
  const par = starsPar(step);
  const finished = state.left.length === 0;
  const total = step.capture ? squaresOf(step.fen, "b").length : (step.stars?.length ?? 0);

  const onMove = (from: Square, to: Square) => {
    if (finished) return;
    const next = starsMove(state, from, to, !!step.capture);
    if (!next) return;
    const got = next.left.length < state.left.length;
    sfx(step.capture && got ? "capture" : got ? "correct" : "move");
    setLast([from, to]);
    if (next.left.length === 0) {
      setState(next);
      api.done(next.moves <= total ? "Perfect, no wasted moves." : undefined);
      return;
    }
    // Out of moves, or stuck (a pawn with nothing left to do): start over
    // instead of leaving the learner on a board with no way to finish.
    const over = next.moves >= par;
    if (over || !starsHint(next, !!step.capture, par - next.moves)) {
      sfx("wrong");
      setShake((k) => k + 1);
      api.wrong(
        over
          ? `That took more than ${par} moves. Start again and look for a shorter way.`
          : "You can't get them all from here. Start again.",
      );
      setState(starsStart(step));
      setLast(null);
      return;
    }
    setState(next);
  };

  // after two failed tries, an arrow for the next move of a shortest way from here
  const capture = !!step.capture;
  const hint = useMemo(
    () => (api.misses >= 2 && !finished ? starsHint(state, capture, par - state.moves) : null),
    [api.misses, finished, state, capture, par],
  );

  return {
    board: (
      <BoardFrame>
        <Board
          fen={state.fen}
          movable={finished ? null : "w"}
          dests={finished ? EMPTY_DESTS : dests(state.fen)}
          onMove={onMove}
          lastMove={last}
          stars={step.capture ? undefined : state.left}
          shakeKey={shake}
          hintArrow={hint}
          {...decor(step)}
        />
      </BoardFrame>
    ),
    text: (
      <StepText text={step.text}>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <span className="chip h-8 text-sm">
            {step.capture ? "Pieces left" : "Stars left"}: {state.left.length}
          </span>
          <span className="chip h-8 text-sm">
            Moves: {state.moves} / {par}
          </span>
        </div>
        {hint && <p className="label mt-3 !text-link">The arrow shows a shortest way.</p>}
        <MoveKeys fen={state.fen} disabled={finished} onMove={onMove} />
      </StepText>
    ),
  };
}

// ---------------------------------------------------------------------------

/** One correct move for a move step, used by Show me. */
function solutionMove(step: MoveStep, fen: string, at: number): [Square, Square] | null {
  if (step.goal.type === "line") {
    const u = step.goal.moves[at];
    return u ? [u.slice(0, 2) as Square, u.slice(2, 4) as Square] : null;
  }
  for (const [from, tos] of dests(fen)) {
    for (const to of tos) {
      const p = play(fen, from, to);
      if (p && checkMove(step.goal, fen, p, at).ok) return [from, to];
    }
  }
  return null;
}

export function useMove(step: MoveStep, api: StepApi) {
  const [fen, setFen] = useState(step.fen);
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const [last, setLast] = useState<[Square, Square] | null>(null);
  const [badge, setBadge] = useState<{ square: Square; kind: BadgeKind; key: number } | null>(null);
  const [shake, setShake] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const side: Side = turn(fen);
  const onMove = (from: Square, to: Square, promotion?: PieceRole) => {
    if (busy || finished) return;
    const p = play(fen, from, to, promotion);
    if (!p) return;
    const r = checkMove(step.goal, fen, p, at);
    if (!r.ok) {
      sfx("wrong");
      setShake((k) => k + 1);
      setBadge({ square: to, kind: "bad", key: Date.now() });
      api.wrong(step.wrong ?? "Not that move. Try again.");
      return;
    }
    sfx(soundFor(p));
    setFen(p.fen);
    setLast([from, to]);
    setBadge({ square: to, kind: "good", key: Date.now() });
    if (r.done) {
      setFinished(true);
      api.done(step.done);
      return;
    }
    if (r.reply) {
      setBusy(true);
      timer.current = setTimeout(() => {
        const q = playUci(p.fen, r.reply!);
        if (q) {
          sfx(soundFor(q));
          setFen(q.fen);
          setLast([r.reply!.slice(0, 2) as Square, r.reply!.slice(2, 4) as Square]);
        }
        setAt(r.next);
        setBusy(false);
      }, 550);
    } else {
      setAt(r.next);
    }
  };

  const hint = api.misses >= 2 && !finished && !busy ? solutionMove(step, fen, at) : null;
  return {
    board: (
      <BoardFrame>
        <Board
          fen={fen}
          movable={finished || busy ? null : side}
          dests={finished || busy ? EMPTY_DESTS : dests(fen)}
          onMove={onMove}
          lastMove={last}
          badge={badge}
          check={kingInCheck(fen)}
          shakeKey={shake}
          hintArrow={hint}
          {...decor(step)}
          highlights={at === 0 && !last ? step.highlights : undefined}
          arrows={at === 0 && !last ? step.arrows : undefined}
        />
      </BoardFrame>
    ),
    text: (
      <StepText title={step.title} text={step.text}>
        {hint && <p className="label mt-3 !text-link">The arrow shows a right move.</p>}
        <MoveKeys fen={fen} disabled={finished || busy} onMove={onMove} />
      </StepText>
    ),
  };
}

// ---------------------------------------------------------------------------

export function usePlay(step: PlayStep, api: StepApi) {
  const player: Side = step.side ?? "w";
  const [fen, setFen] = useState(step.fen);
  const [count, setCount] = useState(0);
  const [last, setLast] = useState<[Square, Square] | null>(null);
  const [thinking, setThinking] = useState(false);
  const [result, setResult] = useState<Outcome>(null);
  // the computer's last move, for screen readers
  const [reply, setReply] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const finish = (o: Outcome) => {
    setResult(o);
    if (o === "win") {
      sfx("solved");
      api.done(step.done);
    } else if (o === "draw" && step.goal === "game") {
      api.done("A draw. That counts. Next time, go for the win.");
    } else {
      sfx("wrong");
      const why =
        o === "draw"
          ? "That's a draw, and this one needs a win."
          : step.goal === "mate" && step.moves && count >= step.moves
            ? `Out of moves: mate within ${step.moves}.`
            : "The computer won this one.";
      api.wrong(`${why} Have another go.`, { retry: true });
    }
  };

  const onMove = (from: Square, to: Square, promotion?: PieceRole) => {
    if (thinking || result) return;
    const p = play(fen, from, to, promotion);
    if (!p) return;
    sfx(soundFor(p));
    const n = count + 1;
    setFen(p.fen);
    setCount(n);
    setLast([from, to]);
    const o = playOutcome(step.goal, p.fen, player, p, n, step.moves);
    if (o) return finish(o);
    setThinking(true);
    timer.current = setTimeout(() => {
      const uci = botMove(p.fen, step.bot);
      if (!uci) {
        setThinking(false);
        // no reply: in pawn games the stuck side loses; otherwise the rules decide
        return finish(playOutcome(step.goal, p.fen, player, null, n, step.moves) ?? "win");
      }
      const q = playUci(p.fen, uci)!;
      sfx(soundFor(q));
      setReply(q.move.san);
      setFen(q.fen);
      setLast([uci.slice(0, 2) as Square, uci.slice(2, 4) as Square]);
      setThinking(false);
      const o2 = playOutcome(step.goal, q.fen, player, q, n, step.moves);
      if (o2) finish(o2);
    }, 450);
  };

  const live = !thinking && !result;
  const status =
    step.goal === "develop"
      ? `Move ${Math.min(count + (live ? 1 : 0), step.moves ?? 0)} of ${step.moves}`
      : step.goal === "mate" && step.moves
        ? `Moves left: ${Math.max(step.moves - count, 0)}`
        : `Your moves: ${count}`;

  return {
    board: (
      <BoardFrame>
        <Board
          fen={fen}
          orientation={player === "b" ? "black" : "white"}
          movable={live ? player : null}
          dests={live ? dests(fen) : EMPTY_DESTS}
          onMove={onMove}
          lastMove={last}
          check={kingInCheck(fen)}
        />
      </BoardFrame>
    ),
    text: (
      <StepText title={step.title} text={step.text}>
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <span className="chip h-8 text-sm">{status}</span>
          <span className="chip h-8 text-sm" aria-live="polite">
            {!thinking && reply && <span className="sr-only">Computer played {spokenSan(reply)}. </span>}
            {thinking ? "Computer is thinking…" : result ? "Game over" : "Your move"}
          </span>
        </div>
        <MoveKeys fen={fen} disabled={!live} onMove={onMove} />
      </StepText>
    ),
  };
}
