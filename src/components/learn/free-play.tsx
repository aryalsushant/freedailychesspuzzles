"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Square } from "chess.js";
import { Board } from "@/components/board/board";
import { SoundToggle } from "@/components/player/sound-toggle";
import type { PieceRole } from "@/lib/chess-utils";
import { botMove } from "@/lib/learn/bot";
import { START_FEN, dests, load, materialDiff, play, playUci, squaresOf, type Played } from "@/lib/learn/rules";
import type { BotStyle, Side } from "@/lib/learn/types";
import { play as sfx, unlockAudio } from "@/lib/sound";
import { MoveInput } from "@/components/player/move-input";
import { parseTypedMove } from "@/lib/typed-move";
import { spokenSan } from "@/lib/spoken-move";
import { soundFor } from "./step-views";

/** A free game against the Noob Mode engine. Nothing is saved; it's for practice. */

const LEVELS: { id: BotStyle; label: string; note: string }[] = [
  { id: "random", label: "Beginner", note: "Moves at random, but takes free pieces." },
  { id: "easy", label: "Easy", note: "Looks one move ahead. Makes mistakes." },
  { id: "fair", label: "Harder", note: "Looks ahead more carefully." },
];

interface Ply {
  fen: string;
  san: string;
  from: Square;
  to: Square;
}

type End = { result: "win" | "loss" | "draw"; why: string } | null;

/** The game in progress, kept on this device so a reload doesn't lose it. */
const SAVE_KEY = "fdcp:practice:v1";
interface Saved {
  me: Side;
  level: BotStyle;
  history: Ply[];
}
const noop = () => () => {};
const readRaw = () => {
  try {
    return localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
};
function parseSaved(raw: string | null): Saved | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Saved;
    if ((v.me !== "w" && v.me !== "b") || !LEVELS.some((l) => l.id === v.level) || !Array.isArray(v.history)) return null;
    return v;
  } catch {
    return null;
  }
}
function writeSaved(v: Saved | null) {
  try {
    if (v) localStorage.setItem(SAVE_KEY, JSON.stringify(v));
    else localStorage.removeItem(SAVE_KEY);
  } catch {
    // private mode: the game just isn't kept
  }
}

function positionKey(fen: string) {
  return fen.split(" ").slice(0, 4).join(" ");
}

function ending(fen: string, history: Ply[], me: Side): End {
  const c = load(fen);
  if (c.isCheckmate()) return c.turn() === me ? { result: "loss", why: "Checkmate." } : { result: "win", why: "Checkmate!" };
  if (c.isStalemate()) return { result: "draw", why: "Stalemate: no legal move, no check." };
  if (c.isInsufficientMaterial()) return { result: "draw", why: "Not enough pieces left to mate." };
  if (c.isDrawByFiftyMoves()) return { result: "draw", why: "50 moves without a capture or pawn move." };
  const key = positionKey(fen);
  const seen = [START_FEN, ...history.map((h) => h.fen)].filter((f) => positionKey(f) === key).length;
  if (seen >= 3) return { result: "draw", why: "The same position three times." };
  return null;
}

export function FreePlay() {
  const [level, setLevel] = useState<BotStyle>("random");
  const [color, setColor] = useState<Side | "random">("w");
  const [game, setGame] = useState<{ me: Side; level: BotStyle } | null>(null);
  const [history, setHistory] = useState<Ply[]>([]);
  const [thinking, setThinking] = useState(false);
  const [hint, setHint] = useState<[Square, Square] | null>(null);
  const [resigned, setResigned] = useState(false);
  // after the game: how many plies the board is showing (null = the final position)
  const [view, setView] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const savedRaw = useSyncExternalStore(noop, readRaw, () => null);
  const saved = useMemo(() => parseSaved(savedRaw), [savedRaw]);

  const fen = history.length ? history[history.length - 1].fen : START_FEN;
  const me = game?.me ?? "w";
  const end: End = resigned ? { result: "loss", why: "You resigned." } : game ? ending(fen, history, me) : null;
  const myTurn = !!game && !end && !thinking && load(fen).turn() === me;

  // keep the game while it's on; forget it once it's over
  const over = !!end;
  useEffect(() => {
    if (!game) return;
    writeSaved(over ? null : { me: game.me, level: game.level, history });
  }, [game, history, over]);

  const reply = (afterFen: string, hist: Ply[], lvl: BotStyle) => {
    if (ending(afterFen, hist, me)) return;
    setThinking(true);
    timer.current = setTimeout(() => {
      const uci = botMove(afterFen, lvl);
      if (uci) {
        const q = playUci(afterFen, uci)!;
        sfx(soundFor(q));
        setHistory([...hist, toPly(q)]);
      }
      setThinking(false);
    }, 380);
  };

  const stopTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    setThinking(false);
  };

  const start = (lvl: BotStyle = level) => {
    stopTimer();
    unlockAudio();
    const side: Side = color === "random" ? (Math.random() < 0.5 ? "w" : "b") : color;
    setLevel(lvl);
    setGame({ me: side, level: lvl });
    setHistory([]);
    setHint(null);
    setResigned(false);
    setView(null);
    if (side === "b") reply(START_FEN, [], lvl);
  };

  const resume = () => {
    if (!saved) return;
    stopTimer();
    unlockAudio();
    setGame({ me: saved.me, level: saved.level });
    setHistory(saved.history);
    setHint(null);
    setResigned(false);
    setView(null);
    const last = saved.history.length ? saved.history[saved.history.length - 1].fen : START_FEN;
    if (load(last).turn() !== saved.me) reply(last, saved.history, saved.level);
  };

  const onMove = (from: Square, to: Square, promotion?: PieceRole) => {
    if (!myTurn || !game) return;
    const p = play(fen, from, to, promotion);
    if (!p) return;
    sfx(soundFor(p));
    setHint(null);
    const next = [...history, toPly(p)];
    setHistory(next);
    const e = ending(p.fen, next, me);
    if (e) {
      sfx(e.result === "win" ? "solved" : "wrong");
      return;
    }
    reply(p.fen, next, game.level);
  };

  const takeBack = () => {
    if (thinking || !history.length) return;
    // drop plies until it's my move again, removing at least one of mine
    const turnAt = (n: number) => (n === 0 ? "w" : load(history[n - 1].fen).turn());
    let n = history.length - 1;
    while (n > 0 && turnAt(n) !== me) n--;
    if (me === "b" && n < 1) n = 1; // keep the computer's first move
    setHistory(history.slice(0, n));
    setHint(null);
    setResigned(false);
    setView(null);
  };

  const showHint = () => {
    if (!myTurn) return;
    const uci = botMove(fen, "fair");
    if (uci) setHint([uci.slice(0, 2) as Square, uci.slice(2, 4) as Square]);
  };

  // after a win, the next level up; after a loss, the one below
  const at = LEVELS.findIndex((l) => l.id === game?.level);
  const step = end?.result === "win" ? LEVELS[at + 1] : end?.result === "loss" && at > 0 ? LEVELS[at - 1] : undefined;
  const myMoves = history.filter((h) => load(h.fen).turn() !== me).length;
  // the computer's latest move, read out to screen readers with the status
  const lastPly = history.at(-1);
  const botLast = lastPly && load(lastPly.fen).turn() === me ? lastPly : null;
  const shown = end && view !== null ? Math.min(view, history.length) : history.length;
  const shownFen = shown ? history[shown - 1].fen : START_FEN;
  const last = shown ? history[shown - 1] : null;
  const diff = useMemo(() => materialDiff(shownFen), [shownFen]);
  const check = useMemo(() => {
    const c = load(shownFen);
    return c.inCheck() ? (squaresOf(shownFen, c.turn(), "k")[0] ?? null) : null;
  }, [shownFen]);
  const goTo = (n: number) => setView(Math.max(0, Math.min(history.length, n)));

  // after the game, the arrow keys step through it
  const reviewing = !!end && history.length > 0;
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyRef.current = (e) => {
      if (!reviewing || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      const to = ({ ArrowLeft: shown - 1, ArrowRight: shown + 1, Home: 0, End: history.length } as Record<string, number>)[e.key];
      if (to === undefined) return;
      e.preventDefault();
      goTo(to);
    };
  });
  useEffect(() => {
    const on = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  if (!game) {
    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <section className="panel px-5 pb-6 pt-11 sm:px-7">
          <h1 className="plaque plaque-go">Play the computer</h1>
          <p className="text-center text-ink-2">A practice game: it doesn&apos;t count for anything, and you can take back as often as you like.</p>
          <p className="label mt-5">Level</p>
          <div className="mt-2 grid gap-2">
            {LEVELS.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={level === l.id}
                onClick={() => setLevel(l.id)}
                className={`btn w-full justify-between !normal-case !tracking-normal ${level === l.id ? "btn-dark" : ""}`}
              >
                <span className="font-display uppercase tracking-wide">{l.label}</span>
                <span className="truncate text-xs opacity-80">{l.note}</span>
              </button>
            ))}
          </div>
          <p className="label mt-5">You play</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(
              [
                ["w", "White"],
                ["b", "Black"],
                ["random", "Random"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={color === id}
                onClick={() => setColor(id)}
                className={`btn btn-sm w-full ${color === id ? "btn-dark" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>
          {saved && saved.history.length > 0 && (
            <button type="button" onClick={resume} className="btn btn-primary mt-6 w-full">
              Carry on your game ({Math.ceil(saved.history.length / 2)} {saved.history.length > 2 ? "moves" : "move"} in)
            </button>
          )}
          <button type="button" onClick={() => start()} className={`btn btn-go h-14 w-full text-xl ${saved && saved.history.length > 0 ? "mt-3" : "mt-6"}`}>
            {saved && saved.history.length > 0 ? "New game" : "Start"}
          </button>
          <Link href="/learn" className="btn btn-sm mt-3 w-full">
            Back to the levels
          </Link>
        </section>
      </div>
    );
  }

  const status = end
    ? end.why
    : thinking
      ? "Computer is thinking…"
      : check && load(fen).turn() === me
        ? "You're in check!"
        : "Your move";

  const pairs: [Ply | undefined, Ply | undefined][] = [];
  // the list starts with White's move; if I'm Black, the computer's first move is ply 0
  for (let i = 0; i < history.length; i += 2) pairs.push([history[i], history[i + 1]]);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            stopTimer();
            setGame(null);
          }}
          className="btn btn-sm"
        >
          New game
        </button>
        <span className="chip h-8 text-sm">
          {LEVELS.find((l) => l.id === game.level)?.label} · you are {me === "w" ? "White" : "Black"}
        </span>
        <span className="ml-auto">
          <SoundToggle />
        </span>
      </div>
      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:gap-8">
        <div className="mx-auto w-full max-w-[min(100%,34rem,calc(100dvh-14rem))] min-w-[17rem]">
          <MaterialStrip who="Computer" side={me === "w" ? "b" : "w"} diff={diff} />
          <Board
            fen={shownFen}
            orientation={me === "w" ? "white" : "black"}
            movable={myTurn ? me : null}
            dests={myTurn ? dests(fen) : new Map()}
            onMove={onMove}
            lastMove={last ? [last.from, last.to] : null}
            check={check}
            hintArrow={hint}
          />
          <MaterialStrip who="You" side={me} diff={diff} className="mt-2" />
        </div>
        <div className="card px-5 py-5">
          <p
            className="font-display text-2xl text-ink"
            role="status"
            style={{ color: end ? (end.result === "win" ? "var(--good)" : end.result === "loss" ? "var(--bad)" : undefined) : undefined }}
          >
            {botLast && !thinking && <span className="sr-only">Computer played {spokenSan(botLast.san)}. </span>}
            {end ? (end.result === "win" ? "You won! " : end.result === "loss" ? "You lost. " : "Draw. ") : ""}
            {status}
          </p>
          {end && (
            <p className="mt-1 text-sm text-ink-2">
              {myMoves} {myMoves === 1 ? "move" : "moves"} on {LEVELS[at]?.label}.
            </p>
          )}
          {reviewing && (
            <div className="mt-4 flex items-center gap-1.5" role="group" aria-label="Replay the game">
              {(
                [
                  ["First position", 0, "M7 6v12M18 6l-7 6 7 6"],
                  ["Previous move", shown - 1, "M15 6l-6 6 6 6"],
                  ["Next move", shown + 1, "M9 6l6 6-6 6"],
                  ["Last move", history.length, "M17 6v12M6 6l7 6-7 6"],
                ] as const
              ).map(([label, to, d]) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  onClick={() => goTo(to)}
                  disabled={to < 0 || to > history.length || to === shown}
                  className="ibtn"
                >
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={d} />
                  </svg>
                </button>
              ))}
              <span className="tabular ml-2 text-sm text-muted" aria-live="polite">
                {shown}/{history.length}
              </span>
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button type="button" onClick={takeBack} disabled={thinking || history.length < (me === "b" ? 2 : 1)} className="btn btn-sm">
              Take back
            </button>
            <button type="button" onClick={showHint} disabled={!myTurn} className="btn btn-sm">
              Hint
            </button>
            {!end && (
              <button
                type="button"
                onClick={() => {
                  stopTimer();
                  setResigned(true);
                }}
                disabled={!history.length}
                className="btn btn-sm btn-danger"
              >
                Resign
              </button>
            )}
            {end && step && (
              <button type="button" onClick={() => start(step.id)} className="btn btn-sm btn-go">
                {end.result === "win" ? `Next level: ${step.label}` : `Try ${step.label}`}
              </button>
            )}
            {end && (
              <button type="button" onClick={() => start()} className={`btn btn-sm ${step ? "" : "btn-go"}`}>
                Play again
              </button>
            )}
          </div>
          <div className="mt-5">
            <MoveInput
              disabled={!myTurn}
              onSubmit={(text) => {
                const m = parseTypedMove(() => load(fen), text);
                if (!m) return `"${text}" isn't a legal move here.`;
                onMove(m.from, m.to, m.promotion);
                return null;
              }}
            />
          </div>
          <div className="well mt-5 max-h-72 overflow-y-auto px-3 py-2">
            {pairs.length === 0 ? (
              <p className="py-1 text-sm text-muted">Moves show up here.</p>
            ) : (
              <ol className="tabular grid grid-cols-[2.5rem_1fr_1fr] gap-x-2 gap-y-1 font-mono text-sm">
                {pairs.map(([w, b], i) => (
                  <li key={i} className="contents">
                    <span className="text-muted">{i + 1}.</span>
                    {[w, b].map((ply, j) => {
                      const n = i * 2 + j + 1; // plies played up to and including this one
                      if (!ply) return <span key={j} />;
                      if (!reviewing)
                        return (
                          <span key={j} className="text-ink">
                            {ply.san}
                          </span>
                        );
                      return (
                        <button
                          key={j}
                          type="button"
                          onClick={() => goTo(n)}
                          aria-current={n === shown ? "step" : undefined}
                          className={`-mx-1 justify-self-start rounded px-1 text-left ${n === shown ? "bg-ui text-white" : "text-ink hover:bg-well"}`}
                        >
                          {ply.san}
                        </button>
                      );
                    })}
                  </li>
                ))}
              </ol>
            )}
          </div>
          <p className="mt-4 text-sm text-muted">
            Forgot a rule? The{" "}
            <Link href="/learn/cheat-sheet" className="link">
              cheat sheet
            </Link>{" "}
            has every piece and rule.
          </p>
        </div>
      </div>
    </div>
  );
}

function toPly(p: Played): Ply {
  return { fen: p.fen, san: p.move.san, from: p.move.from, to: p.move.to };
}

/**
 * One player's side of the material count: the pieces they're up (the ones
 * they've taken that weren't traded back) and their lead in points.
 */
function MaterialStrip({
  who,
  side,
  diff,
  className = "",
}: {
  who: string;
  side: Side;
  diff: ReturnType<typeof materialDiff>;
  className?: string;
}) {
  const up = diff[side];
  // the pieces shown are the other side's: what this player has taken
  const color = side === "w" ? "b" : "w";
  const lead = side === "w" ? diff.score : -diff.score;
  const label = lead > 0 ? `${who}: up ${lead} ${lead === 1 ? "point" : "points"}` : `${who}: not ahead`;
  return (
    <div className={`flex h-8 items-center gap-2 px-1 text-sm ${className}`} aria-label={label}>
      <span className="font-semibold text-ink-2">{who}</span>
      <span className="flex items-center" aria-hidden="true">
        {up.map((t, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={`/pieces/${color}${t.toUpperCase()}.svg`} alt="" className="-ml-1.5 size-6 first:ml-0" />
        ))}
      </span>
      {lead > 0 && <span className="font-display tabular text-ink">+{lead}</span>}
    </div>
  );
}
