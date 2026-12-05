import type { Chess, Move, Square } from "chess.js";
import { VALUE, load } from "./rules";
import type { BotStyle, Side } from "./types";

/**
 * The Noob Mode opponent. It is meant to lose, but not to look silly: it takes
 * pieces you leave hanging, gets out of check, and in the mating drills it runs
 * for the middle of the board so the player learns to push the king back.
 */

const MATE = 100_000;

const CENTER: number[] = (() => {
  const out: number[] = [];
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const d = Math.max(Math.abs(3.5 - f), Math.abs(3.5 - r));
      out.push(Math.round((3.5 - d) * 10)); // 30 in the middle, 0 on the edge
    }
  }
  return out;
})();

function idx(sq: Square) {
  return (sq.charCodeAt(0) - 97) + (Number(sq[1]) - 1) * 8;
}

/** Score from White's point of view. */
function evaluate(c: Chess, style: BotStyle): number {
  if (c.isCheckmate()) return c.turn() === "w" ? -MATE : MATE;
  if (c.isStalemate() || c.isInsufficientMaterial()) return 0;
  let s = 0;
  let wKing: Square | null = null;
  let bKing: Square | null = null;
  let wOther = 0;
  let bOther = 0;
  for (const row of c.board()) {
    for (const p of row) {
      if (!p) continue;
      const sign = p.color === "w" ? 1 : -1;
      s += sign * VALUE[p.type] * 100;
      if (p.type === "k") {
        if (p.color === "w") wKing = p.square;
        else bKing = p.square;
        continue;
      }
      if (p.color === "w") wOther++;
      else bOther++;
      if (p.type === "p") {
        const adv = p.color === "w" ? Number(p.square[1]) - 2 : 7 - Number(p.square[1]);
        s += sign * adv * (style === "pawns" ? 40 : 4);
      } else if (p.type === "n" || p.type === "b") {
        s += sign * CENTER[idx(p.square)] * 0.6;
      }
    }
  }
  // A lone king wants the middle; the side with the pieces wants it on the edge,
  // with its own king close by.
  if (bKing && wKing && bOther === 0 && wOther > 0) {
    s -= CENTER[idx(bKing)] * 4;
    s -= kingDistance(wKing, bKing) * 6;
  } else if (bKing && wKing && wOther === 0 && bOther > 0) {
    s += CENTER[idx(wKing)] * 4;
    s += kingDistance(wKing, bKing) * 6;
  }
  return s;
}

function kingDistance(a: Square, b: Square) {
  return Math.max(
    Math.abs(a.charCodeAt(0) - b.charCodeAt(0)),
    Math.abs(Number(a[1]) - Number(b[1])),
  );
}

function ordered(c: Chess): Move[] {
  const moves = c.moves({ verbose: true });
  return moves.sort((a, b) => score(b) - score(a));
  function score(m: Move) {
    return (m.captured ? VALUE[m.captured] * 10 - VALUE[m.piece] : 0) + (m.promotion ? 50 : 0) + (m.san.includes("+") ? 5 : 0);
  }
}

function search(c: Chess, depth: number, alpha: number, beta: number, style: BotStyle, ply: number): number {
  if (depth === 0 || c.isGameOver()) {
    const e = evaluate(c, style);
    // prefer faster mates, slower losses
    if (e >= MATE) return e - ply;
    if (e <= -MATE) return e + ply;
    return e;
  }
  const max = c.turn() === "w";
  let best = max ? -Infinity : Infinity;
  for (const m of ordered(c)) {
    c.move(m);
    const v = search(c, depth - 1, alpha, beta, style, ply + 1);
    c.undo();
    if (max) {
      best = Math.max(best, v);
      alpha = Math.max(alpha, v);
    } else {
      best = Math.min(best, v);
      beta = Math.min(beta, v);
    }
    if (beta <= alpha) break;
  }
  return best;
}

export interface BotOptions {
  /** Random source, so tests can be repeatable. */
  rand?: () => number;
}

/** Picks a move (UCI) for the side to move, or null if there is none. */
export function botMove(fen: string, style: BotStyle, opts: BotOptions = {}): string | null {
  const rand = opts.rand ?? Math.random;
  const c = load(fen);
  const moves = c.moves({ verbose: true });
  if (!moves.length) return null;
  const me: Side = c.turn();
  const uci = (m: Move) => m.from + m.to + (m.promotion ?? "");

  if (style === "random") {
    const caps = moves.filter((m) => m.captured && !isDefended(c, m));
    if (caps.length && rand() < 0.5) return uci(caps[Math.floor(rand() * caps.length)]);
    // don't hang a piece on purpose: prefer moves that land on a safe square
    const safe = moves.filter((m) => !landsUnsafe(c, m));
    const pool = safe.length ? safe : moves;
    return uci(pool[Math.floor(rand() * pool.length)]);
  }

  // Two plies: it sees what you can take back, never a deeper plan. The noise
  // (in centipawns) is what keeps "easy" beatable.
  const depth = 2;
  const noise = style === "easy" ? 120 : style === "fair" ? 25 : style === "pawns" ? 15 : 4;
  let best: Move = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    c.move(m);
    const raw = search(c, depth - 1, -Infinity, Infinity, style, 1);
    c.undo();
    const v = (me === "w" ? raw : -raw) + rand() * noise;
    if (v > bestScore) {
      bestScore = v;
      best = m;
    }
  }
  return uci(best);
}

function landsUnsafe(c: Chess, m: Move): boolean {
  if (m.piece === "k") return false;
  c.move(m);
  const hit = c.isAttacked(m.to, c.turn());
  c.undo();
  return hit && VALUE[m.piece] > (m.captured ? VALUE[m.captured] : 0);
}

function isDefended(c: Chess, m: Move): boolean {
  c.move(m);
  const hit = c.isAttacked(m.to, c.turn());
  c.undo();
  return hit && VALUE[m.piece] > VALUE[m.captured!];
}
