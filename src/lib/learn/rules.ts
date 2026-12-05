import { Chess, type Move, type Square } from "chess.js";
import type { PieceRole } from "@/lib/chess-utils";
import type { Side } from "./types";

/**
 * Lesson boards break the normal rules on purpose: a rook alone on the board, or
 * White moving three times in a row to collect stars. chess.js handles boards
 * without kings when validation is skipped; we only have to set whose turn it is.
 */

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export function load(fen: string): Chess {
  return new Chess(fen, { skipValidation: true });
}

/** Same position with `side` to move (and no en-passant square, which would be stale). */
export function withTurn(fen: string, side: Side): string {
  const parts = fen.split(" ");
  while (parts.length < 6) parts.push(["w", "-", "-", "0", "1"][parts.length - 1]);
  if (parts[1] === side) return parts.join(" ");
  parts[1] = side;
  parts[3] = "-";
  return parts.join(" ");
}

export function turn(fen: string): Side {
  return (fen.split(" ")[1] as Side) ?? "w";
}

/** Legal destinations for the side to move. */
export function dests(fen: string): Map<Square, Square[]> {
  const m = new Map<Square, Square[]>();
  for (const mv of load(fen).moves({ verbose: true })) {
    const l = m.get(mv.from) ?? [];
    if (!l.includes(mv.to)) l.push(mv.to);
    m.set(mv.from, l);
  }
  return m;
}

/** Squares a piece standing on `sq` could move to, whoever's turn it is. */
export function movesFrom(fen: string, sq: Square): Square[] {
  const c = load(fen);
  const p = c.get(sq);
  if (!p) return [];
  const f = withTurn(fen, p.color);
  return [...new Set(load(f).moves({ square: sq, verbose: true }).map((m) => m.to))];
}

export interface Played {
  fen: string;
  move: Move;
  uci: string;
  check: boolean;
  mate: boolean;
  stalemate: boolean;
}

/** Plays a move; null if it isn't legal. Pawns reaching the end become queens unless told otherwise. */
export function play(fen: string, from: Square, to: Square, promotion?: PieceRole): Played | null {
  const c = load(fen);
  const p = c.get(from);
  if (!p) return null;
  const promo = promotion ?? (p.type === "p" && (to[1] === "8" || to[1] === "1") ? "q" : undefined);
  let move: Move;
  try {
    move = c.move({ from, to, promotion: promo });
  } catch {
    return null;
  }
  return {
    fen: c.fen(),
    move,
    uci: from + to + (move.promotion ?? ""),
    check: c.inCheck(),
    mate: c.isCheckmate(),
    stalemate: c.isStalemate(),
  };
}

export function playUci(fen: string, uci: string): Played | null {
  return play(fen, uci.slice(0, 2) as Square, uci.slice(2, 4) as Square, (uci[4] as PieceRole) || undefined);
}

/** Squares holding pieces of a colour (optionally one type). */
export function squaresOf(fen: string, color: Side, type?: PieceRole): Square[] {
  const out: Square[] = [];
  for (const row of load(fen).board()) {
    for (const cell of row) {
      if (cell && cell.color === color && (!type || cell.type === type)) out.push(cell.square);
    }
  }
  return out;
}

/** Puts a piece (FEN letter) on a square. */
export function put(fen: string, letter: string, sq: Square): string {
  const c = load(fen);
  const color: Side = letter === letter.toUpperCase() ? "w" : "b";
  c.put({ type: letter.toLowerCase() as PieceRole, color }, sq);
  return c.fen();
}

/** Squares attacked by `by`. */
export function attacked(fen: string, sq: Square, by: Side): boolean {
  return load(fen).isAttacked(sq, by);
}

export const VALUE: Record<PieceRole, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Material for one side. */
export function material(fen: string, side: Side): number {
  let n = 0;
  for (const row of load(fen).board()) for (const c of row) if (c && c.color === side) n += VALUE[c.type];
  return n;
}

/**
 * Who is up material, piece type by piece type, as chess sites show it beside
 * the board: `w` lists the pieces White has more of, `b` the ones Black has
 * more of, biggest first; `score` is White's lead in points. Comparing the two
 * sides (rather than counting losses) keeps promotions right.
 */
export function materialDiff(fen: string): { w: PieceRole[]; b: PieceRole[]; score: number } {
  const n: Record<string, number> = {};
  for (const row of load(fen).board()) for (const c of row) if (c) n[c.color + c.type] = (n[c.color + c.type] ?? 0) + 1;
  const out = { w: [] as PieceRole[], b: [] as PieceRole[], score: 0 };
  for (const t of ["q", "r", "b", "n", "p"] as const) {
    const d = (n["w" + t] ?? 0) - (n["b" + t] ?? 0);
    for (let i = 0; i < Math.abs(d); i++) out[d > 0 ? "w" : "b"].push(t);
    out.score += d * VALUE[t];
  }
  return out;
}

const NAMES: Record<PieceRole, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
export function pieceName(type: PieceRole): string {
  return NAMES[type];
}
