import type { Square } from "chess.js";
import { movesFrom } from "../rules";

export { START_FEN } from "../rules";

const FILES = "abcdefgh";

/**
 * Builds a FEN from a square map, so lesson positions read like what they show:
 * pos({ e1: "K", e8: "k", a1: "R" }). Upper case is White.
 */
export function pos(pieces: Record<string, string>, turn: "w" | "b" = "w", castling = "-", ep = "-"): string {
  const rows: string[] = [];
  for (let r = 8; r >= 1; r--) {
    let row = "";
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = pieces[`${FILES[f]}${r}`];
      if (p) {
        if (empty) row += empty;
        empty = 0;
        row += p;
      } else empty++;
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return `${rows.join("/")} ${turn} ${castling} ${ep} 0 1`;
}

/** The squares a piece can move to, worked out from the rules, for "tap every square" steps. */
export function reach(fen: string, sq: Square): Square[] {
  return movesFrom(fen, sq);
}

/** Every square on a rank, e.g. rank(2) = a2..h2. */
export function rank(n: number): Square[] {
  return [...FILES].map((f) => `${f}${n}` as Square);
}

export function sq(...list: string[]): Square[] {
  return list as Square[];
}
