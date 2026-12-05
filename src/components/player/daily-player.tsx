"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import Link from "next/link";
import { Board } from "@/components/board/board";
import { LogoMark } from "@/components/logo";
import { formatShortDate } from "@/lib/date";
import { applyUci, kingInCheck, legalDests, soundFor, uciLineToSan, type PieceRole } from "@/lib/chess-utils";
import { PLACEHOLDER_FEN } from "@/lib/chess";
import { play, unlockAudio } from "@/lib/sound";
import { SLOTS } from "@/lib/site";
import { totalMs } from "@/lib/share";
import type { DailySet, PuzzleState } from "@/lib/types";
import { liveEngine, practiceEngine, type PuzzleEngine } from "./engine";
import { ProgressRail, reachable } from "./progress-rail";
import { PuzzlePanel, type Message, type Phase } from "./puzzle-panel";

// Only shown at the end of a set, and it pulls in the leaderboard code.
const ResultsPanel = dynamic(() => import("./results-panel").then((m) => m.ResultsPanel), {
  loading: () => <div className="card h-96 animate-pulse" aria-busy="true" />,
});

export interface DailyPlayerProps {
  set: DailySet;
  /** Which puzzle to open first (0-5). */
  initialIdx?: number;
  /** Title block; sits above the board on phones and beside it on desktop. */
  heading?: React.ReactNode;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** How long a solved puzzle stays up before the next one opens. */
const AUTO_NEXT_MS = 1600;

/**
 * Interactive player for a daily set. Today's set is validated by the server
 * and counts for streaks and the leaderboard; past sets are practice only.
 */
export function DailyPlayer({ set, initialIdx, heading }: DailyPlayerProps) {
  const engine: PuzzleEngine = useMemo(() => (set.isToday ? liveEngine(set.day) : practiceEngine(set)), [set]);
  const [states, setStates] = useState<Record<number, PuzzleState>>({});
  const [idx, setIdx] = useState(initialIdx ?? 0);
  const [view, setView] = useState<"puzzle" | "results">("puzzle");
  // Today's clock starts when a puzzle is opened, so a fresh run waits behind
  // a Start button instead of opening puzzle 1 on page load. "checking" covers
  // the board until we know whether a run already exists.
  const gated = engine.mode === "live";
  const [gate, setGate] = useState<"checking" | "waiting" | "open">(gated ? "checking" : "open");
  // Play pressed before we knew whether a run exists: start as soon as we do.
  const playPressed = useRef(false);
  const [pressed, setPressed] = useState(false);
  // Today's positions arrive with each puzzle's state once it's opened.
  const puzzles = useMemo(
    () =>
      set.puzzles.map((p, i) =>
        p.fen ? p : { ...p, fen: states[i]?.fen ?? null, setup: states[i]?.setup ?? null },
      ),
    [set.puzzles, states],
  );
  const puzzle = puzzles[idx];
  const known = Boolean(puzzle.fen);

  const chessRef = useRef<Chess>(new Chess(set.puzzles[initialIdx ?? 0].fen ?? PLACEHOLDER_FEN));
  const [fen, setFen] = useState(set.puzzles[initialIdx ?? 0].fen ?? PLACEHOLDER_FEN);
  const [lastMove, setLastMove] = useState<[Square, Square] | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [message, setMessage] = useState<Message>({ kind: "loading" });
  const [badge, setBadge] = useState<{ square: Square; kind: "good" | "bad"; key: number } | null>(null);
  const [hint, setHint] = useState<{ from: Square; to: Square | null } | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [clockOffset, setClockOffset] = useState(0);
  const gen = useRef(0);

  const solverColor = useMemo(() => {
    const c = new Chess(puzzle.fen ?? PLACEHOLDER_FEN);
    return c.turn() === "w" ? "black" : "white"; // the setup move is the opponent's
  }, [puzzle.fen]);

  // Stepping through a finished puzzle's line: null shows the final position.
  const [review, setReview] = useState<number | null>(null);
  // the puzzle just solved on the board, which moves on by itself after a beat
  const [autoNextFor, setAutoNextFor] = useState<number | null>(null);

  const putState = useCallback((s: PuzzleState) => setStates((prev) => ({ ...prev, [s.idx]: s })), []);

  const showFinal = useCallback(
    (c: Chess, i: number, s: PuzzleState) => {
      const setup = set.puzzles[i].setup ?? s.setup;
      const line = [...(setup ? [setup] : []), ...(s.solution ?? s.played.slice(1))];
      let last: [Square, Square] | null = null;
      for (const u of line) {
        const m = applyUci(c, u);
        if (m) last = [m.from, m.to];
      }
      setFen(c.fen());
      setLastMove(last);
      setPhase(s.revealed ? "failed" : "solved");
      setMessage({ kind: s.revealed ? "failed" : "solved", state: s });
    },
    [set.puzzles],
  );

  const openPuzzle = useCallback(
    async (i: number, opts: { quiet?: boolean } = {}) => {
      const g = ++gen.current;
      const p = set.puzzles[i];
      setIdx(i);
      setReview(null);
      setAutoNextFor(null);
      if (p.fen) setFen(p.fen);
      setLastMove(null);
      setBadge(null);
      setHint(null);
      setPhase("loading");
      setMessage({ kind: "loading" });
      let s: PuzzleState;
      try {
        s = await engine.open(i);
      } catch (e) {
        if (g !== gen.current) return;
        setPhase("error");
        setMessage({ kind: "error", text: (e as Error).message });
        return;
      }
      if (g !== gen.current) return;
      const startFen = p.fen ?? s.fen;
      const setup = p.setup ?? s.setup;
      if (!startFen || !setup) {
        setPhase("error");
        setMessage({ kind: "error", text: "Couldn't load this puzzle. Try again." });
        return;
      }
      const c = new Chess(startFen);
      chessRef.current = c;
      setFen(startFen);
      putState(s);
      setClockOffset(Date.parse(s.serverNow) - Date.now());
      if (s.finished) {
        showFinal(c, i, s);
        return;
      }
      if (s.ply <= 1) {
        setPhase("intro");
        setMessage({ kind: "intro" });
        await sleep(opts.quiet ? 250 : 650);
        if (g !== gen.current) return;
        const m = applyUci(c, setup);
        if (m) {
          setFen(c.fen());
          setLastMove([m.from, m.to]);
          play(soundFor(m, c));
        }
      } else {
        let last: [Square, Square] | null = null;
        for (const u of s.played) {
          const m = applyUci(c, u);
          if (m) last = [m.from, m.to];
        }
        setFen(c.fen());
        setLastMove(last);
      }
      setPhase("play");
      setMessage({ kind: "turn" });
    },
    [engine, putState, set.puzzles, showFinal],
  );

  // restore progress, then open the first unfinished puzzle
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let restored: PuzzleState[] = [];
      try {
        restored = await engine.restore();
      } catch {
        // offline or no session yet: start fresh
      }
      if (cancelled) return;
      const map: Record<number, PuzzleState> = {};
      for (const s of restored) map[s.idx] = s;
      setStates(map);
      const allDone = set.puzzles.every((_, i) => map[i]?.finished);
      const firstOpen = set.puzzles.findIndex((_, i) => !map[i]?.finished);
      const resume = allDone ? set.puzzles.length - 1 : Math.max(0, firstOpen);
      // a link to a later puzzle can't skip ahead: it opens once the earlier ones are done
      const start = initialIdx != null && reachable(set.puzzles.length, map, initialIdx) ? initialIdx : resume;
      if (gated && restored.length === 0 && !playPressed.current) {
        setGate("waiting");
        setPhase("loading");
        setMessage({ kind: "ready" });
        return;
      }
      setGate("open");
      if (allDone && initialIdx == null) setView("results");
      void openPuzzle(start);
    })();
    return () => {
      cancelled = true;
      gen.current++;
    };
  }, [engine, gated, initialIdx, openPuzzle, set.puzzles]);

  const startRun = useCallback(
    (i = 0) => {
      unlockAudio();
      setGate("open");
      void openPuzzle(i);
    },
    [openPuzzle],
  );

  const allFinished = set.puzzles.every((_, i) => states[i]?.finished);

  const afterFinish = useCallback(
    (next: Record<number, PuzzleState>) => {
      if (set.puzzles.every((_, i) => next[i]?.finished)) {
        setTimeout(() => {
          play("complete");
          setView("results");
        }, 1100);
      }
    },
    [set.puzzles],
  );

  const onMove = useCallback(
    async (from: Square, to: Square, promotion?: PieceRole) => {
      if (phase !== "play") return;
      unlockAudio();
      const c = chessRef.current;
      const prevLast = lastMove;
      let m;
      try {
        m = c.move({ from, to, promotion });
      } catch {
        play("illegal");
        return;
      }
      setFen(c.fen());
      setLastMove([from, to]);
      setHint(null);
      setBadge(null);
      play(soundFor(m, c));
      const uci = from + to + (m.promotion ?? "");
      setPhase("busy");
      const g = gen.current;
      const t0 = performance.now();
      let r;
      try {
        r = await engine.move(idx, uci, c.isCheckmate());
      } catch (e) {
        if (g !== gen.current) return;
        c.undo();
        setFen(c.fen());
        setLastMove(prevLast);
        setPhase("play");
        setMessage({ kind: "error", text: (e as Error).message });
        return;
      }
      if (g !== gen.current) return;
      const next = { ...states, [idx]: r.state };
      putState(r.state);

      if (r.finished && !r.correct) {
        // finished elsewhere (another tab)
        showFinal(new Chess(puzzle.fen ?? PLACEHOLDER_FEN), idx, r.state);
        return;
      }

      if (r.correct) {
        setBadge({ square: to, kind: "good", key: Date.now() });
        if (r.done) {
          setTimeout(() => play("solved"), 140);
          setPhase("solved");
          setMessage({ kind: "solved", state: r.state });
          setAutoNextFor(idx);
          afterFinish(next);
          return;
        }
        setMessage({ kind: "good" });
        play("correct");
        await sleep(Math.max(120, 450 - (performance.now() - t0)));
        if (g !== gen.current || !r.reply) return;
        const rm = applyUci(c, r.reply);
        if (rm) {
          setFen(c.fen());
          setLastMove([rm.from, rm.to]);
          setBadge(null);
          play(soundFor(rm, c));
        }
        setPhase("play");
        return;
      }

      setBadge({ square: to, kind: "bad", key: Date.now() });
      setShakeKey((k) => k + 1);
      play("wrong");
      setMessage({ kind: "wrong" });
      await sleep(480);
      if (g !== gen.current) return;
      c.undo();
      setFen(c.fen());
      setLastMove(prevLast);
      setBadge(null);
      setPhase("play");
    },
    [afterFinish, engine, idx, lastMove, phase, puzzle.fen, putState, showFinal, states],
  );

  const onHint = useCallback(async () => {
    if (phase !== "play") return;
    unlockAudio();
    const level: 1 | 2 = hint ? 2 : 1;
    if (hint?.to) return;
    const g = gen.current;
    try {
      const r = await engine.hint(idx, level);
      if (g !== gen.current) return;
      putState(r.state);
      setHint({ from: r.from as Square, to: (r.to as Square) ?? null });
      setMessage({ kind: "hint", level });
      play("hint");
    } catch (e) {
      setMessage({ kind: "error", text: (e as Error).message });
    }
  }, [engine, hint, idx, phase, putState]);

  const onReveal = useCallback(async () => {
    if (phase !== "play") return;
    const g = gen.current;
    setPhase("busy");
    let s: PuzzleState;
    try {
      s = await engine.reveal(idx);
    } catch (e) {
      setPhase("play");
      setMessage({ kind: "error", text: (e as Error).message });
      return;
    }
    if (g !== gen.current) return;
    putState(s);
    setHint(null);
    setBadge(null);
    setPhase("failed");
    setMessage({ kind: "failed", state: s });
    const c = chessRef.current;
    const line = [...(puzzle.setup ? [puzzle.setup] : []), ...(s.solution ?? [])];
    const remaining = line.slice(c.history().length);
    for (const u of remaining) {
      await sleep(650);
      if (g !== gen.current) return;
      const m = applyUci(c, u);
      if (!m) break;
      setFen(c.fen());
      setLastMove([m.from, m.to]);
      play(soundFor(m, c));
    }
    afterFinish({ ...states, [idx]: s });
  }, [afterFinish, engine, idx, phase, puzzle.setup, putState, states]);

  /** Parse a typed move against the current position; returns an error message or null. */
  const onTypedMove = useCallback(
    (text: string): string | null => {
      if (phase !== "play") return "Wait for your turn.";
      const probe = new Chess(fen);
      const coords = /^([a-h][1-8])-?([a-h][1-8])([qrbn])?$/i.exec(text.replace(/\s/g, ""));
      const san = text.replace(/\s/g, "").replace(/0/g, "O").replace(/^o-o/i, (c) => c.toUpperCase());
      // People type piece letters in lowercase; "b" could be a pawn on the b-file or a bishop.
      const attempts = /^[kqrn]/.test(san) ? [san[0].toUpperCase() + san.slice(1)] : [san];
      if (san[0] === "b") attempts.push("B" + san.slice(1));
      let m = null;
      for (const a of coords ? [] : attempts) {
        try {
          m = new Chess(fen).move(a, { strict: false });
          break;
        } catch {
          // try the next reading
        }
      }
      if (coords) {
        try {
          m = probe.move({ from: coords[1].toLowerCase(), to: coords[2].toLowerCase(), promotion: coords[3]?.toLowerCase() });
        } catch {
          m = null;
        }
      }
      if (!m) return `"${text}" isn't a legal move here.`;
      void onMove(m.from as Square, m.to as Square, m.promotion as PieceRole | undefined);
      return null;
    },
    [fen, onMove, phase],
  );

  const goNext = useCallback(() => {
    const order = [...set.puzzles.keys()];
    const after = order.slice(idx + 1).concat(order.slice(0, idx + 1));
    const next = after.find((i) => !states[i]?.finished);
    if (next == null) {
      setView("results");
      return;
    }
    void openPuzzle(next);
  }, [idx, openPuzzle, set.puzzles, states]);

  // After a solve, open the next puzzle (or the results) on its own. Stepping
  // through the solution or opening another puzzle cancels it.
  useEffect(() => {
    if (autoNextFor !== idx || phase !== "solved" || review != null || view !== "puzzle") return;
    const t = setTimeout(goNext, AUTO_NEXT_MS);
    return () => clearTimeout(t);
  }, [autoNextFor, idx, phase, review, view, goNext]);

  // Warm up the results chunk once the player is underway.
  const anyFinished = Object.values(states).some((s) => s?.finished);
  useEffect(() => {
    if (anyFinished) void import("./results-panel");
  }, [anyFinished]);

  const finished = phase === "solved" || phase === "failed";
  const reviewLine = useMemo(
    () => (finished && puzzle.setup ? [puzzle.setup, ...(states[idx]?.solution ?? [])] : []),
    [finished, puzzle.setup, states, idx],
  );
  const reviewSan = useMemo(() => uciLineToSan(puzzle.fen ?? PLACEHOLDER_FEN, reviewLine), [puzzle.fen, reviewLine]);
  const reviewPly = review ?? reviewLine.length;
  const reviewView = useMemo(() => {
    if (review == null) return null;
    const c = new Chess(puzzle.fen ?? PLACEHOLDER_FEN);
    let last: [Square, Square] | null = null;
    for (const u of reviewLine.slice(0, review)) {
      const m = applyUci(c, u);
      if (m) last = [m.from, m.to];
    }
    return { fen: c.fen(), last };
  }, [review, puzzle.fen, reviewLine]);

  const stepTo = useCallback(
    (k: number) => {
      const n = reviewLine.length;
      const next = Math.max(0, Math.min(n, k));
      if (next === reviewPly) return;
      if (next > reviewPly) play("move");
      setReview(next === n ? null : next);
    },
    [reviewLine.length, reviewPly],
  );

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "h" && phase === "play") void onHint();
      if (!finished) return;
      if (e.key === "n" || e.key === "Enter") goNext();
      else if (e.key === "ArrowLeft") stepTo(reviewPly - 1);
      else if (e.key === "ArrowRight") stepTo(reviewPly + 1);
      else if (e.key === "Home") stepTo(0);
      else if (e.key === "End") stepTo(reviewLine.length);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finished, goNext, onHint, phase, reviewLine.length, reviewPly, stepTo]);

  const interactive = phase === "play";
  const dests = useMemo(
    () => (interactive ? legalDests(new Chess(fen)) : new Map<Square, Square[]>()),
    [fen, interactive],
  );
  const shownFen = reviewView?.fen ?? fen;
  const check = useMemo(() => kingInCheck(new Chess(shownFen)), [shownFen]);
  const state = states[idx];
  const finishedBase = totalMs(set.puzzles.map((_, i) => (i === idx ? undefined : states[i])));

  if (gate !== "open") {
    return (
      <Splash
        number={set.number}
        day={set.day}
        loading={gate === "checking" && pressed}
        onPlay={() => {
          if (gate === "waiting") startRun(0);
          else {
            unlockAudio();
            playPressed.current = true;
            setPressed(true);
          }
        }}
      />
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_auto_1fr] lg:gap-x-10 lg:gap-y-6">
      {heading && <div className="min-w-0 lg:col-start-2 lg:row-start-1">{heading}</div>}
      <div className="min-w-0 lg:col-start-2 lg:row-start-2">
        <ProgressRail
          puzzles={set.puzzles}
          states={states}
          current={view === "results" ? -1 : idx}
          onSelect={(i) => {
            if (!reachable(set.puzzles.length, states, i)) return;
            setView("puzzle");
            if (i !== idx || phase === "error") void openPuzzle(i, { quiet: true });
          }}
        />
      </div>
      <div className="relative mx-auto w-full min-w-0 max-w-[min(100%,calc(100svh-7.5rem))] lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:mx-0 lg:justify-self-end">
        {!known && <LoadingCover />}
        <Board
          fen={shownFen}
          orientation={solverColor}
          movable={interactive ? (solverColor === "white" ? "w" : "b") : null}
          dests={dests}
          lastMove={reviewView ? reviewView.last : lastMove}
          check={check}
          badge={reviewView ? null : badge}
          hintSquare={hint && !hint.to ? hint.from : null}
          hintArrow={hint?.to ? [hint.from, hint.to] : null}
          onMove={onMove}
          shakeKey={shakeKey}
          accent={SLOTS[puzzle.slot - 1]?.color}
          ariaLabel={`Puzzle ${idx + 1}: ${solverColor} to move`}
        />
      </div>

      <aside className="min-w-0 lg:col-start-2 lg:row-start-3">
        {view === "results" && allFinished ? (
          <ResultsPanel set={set} states={states} mode={engine.mode} onReview={(i) => { setView("puzzle"); void openPuzzle(i, { quiet: true }); }} />
        ) : (
          <PuzzlePanel
            set={set}
            puzzle={puzzle}
            state={state}
            mode={engine.mode}
            phase={phase}
            message={message}
            solverColor={solverColor}
            clockOffset={clockOffset}
            finishedBaseMs={finishedBase}
            hintLevel={hint ? (hint.to ? 2 : 1) : 0}
            allFinished={allFinished}
            onHint={onHint}
            onTypedMove={onTypedMove}
            onReveal={onReveal}
            review={finished ? { ply: reviewPly, san: reviewSan, onStep: stepTo } : null}
            onNext={goNext}
            onRetry={() => void openPuzzle(idx)}
            onResults={() => setView("results")}
            slotLabel={SLOTS[puzzle.slot - 1]?.label ?? ""}
            moveCount={puzzle.userMoves}
            lastUci={lastMove ? lastMove.join("") : null}
          />
        )}
      </aside>
    </div>
  );
}

/** Covers the board while a hidden position is on its way from the server. */
function LoadingCover() {
  return (
    <div className="absolute inset-0 z-20 grid place-items-center rounded-lg bg-paper-2" aria-label="Loading">
      <span className="size-6 animate-spin rounded-full border-2 border-line border-t-ink" />
    </div>
  );
}

/**
 * Start screen for today's set, laid out like the splash screens of daily word
 * games. Nothing is timed and no position is sent until Play is pressed.
 */
function Splash({ number, day, loading, onPlay }: { number: number; day: string; loading: boolean; onPlay: () => void }) {
  return (
    <section className="mx-auto flex min-h-[calc(100svh-12rem)] max-w-md flex-col items-center justify-center py-10">
      <LogoMark className="size-20" />
      <div className="panel mt-8 w-full px-5 pb-6 pt-10 sm:px-7">
        <h1 className="plaque">Daily Chess Puzzles</h1>
        <div className="grid grid-cols-2 gap-2.5 text-center">
          <div className="well py-2.5">
            <div className="label">Set</div>
            <div className="font-display text-2xl text-ink">No. {number}</div>
          </div>
          <div className="well py-2.5">
            <div className="label">Date</div>
            <div className="font-display text-2xl text-ink">{formatShortDate(day)}</div>
          </div>
        </div>
        <ol className="mt-5 grid grid-cols-6 gap-1.5" aria-label="Six puzzles, easiest first">
          {SLOTS.map((s) => (
            <li key={s.slot} title={s.label}>
              <span
                className="font-display grid aspect-square place-items-center rounded-[10px] border-[2.5px] border-ui text-lg text-ui shadow-[inset_0_2px_0_rgb(255_255_255/0.45),0_3px_0_var(--ui)]"
                style={{ background: s.color }}
              >
                {s.slot}
              </span>
              <span className="sr-only">{s.label}</span>
            </li>
          ))}
        </ol>
        <div className="mt-1.5 flex justify-between text-xs font-semibold text-muted">
          <span>Beginner</span>
          <span>Master</span>
        </div>
        <button type="button" onClick={onPlay} disabled={loading} className="btn btn-go mt-6 h-16 w-full text-2xl">
          <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
            <path d="M7 4.5v15l12.5-7.5L7 4.5Z" fill="currentColor" stroke="rgb(0 0 0 / 0.25)" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          {loading ? "Loading" : "Play"}
        </button>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Link href="/how-to-play" className="btn btn-sm w-full px-2">
            How to play
          </Link>
          <Link href="/learn" className="btn btn-sm w-full px-2">
            New to chess?
          </Link>
        </div>
      </div>
    </section>
  );
}
