import type { Chess, Square } from "chess.js";
import type { PieceRole } from "./chess-utils";

export interface TypedMove {
  from: Square;
  to: Square;
  promotion?: PieceRole;
}

/**
 * Reads a typed move against a position: standard notation (Nf3, exd5, O-O,
 * e8=Q, with lowercase piece letters allowed) or coordinates (g1f3, e7-e8q).
 * `load` makes a fresh board for each attempt, so callers can pass a loader that
 * skips validation (lesson boards without kings). Returns null if it isn't legal.
 */
export function parseTypedMove(load: () => Chess, text: string): TypedMove | null {
  const clean = text.replace(/\s/g, "");
  const coords = /^([a-h][1-8])-?([a-h][1-8])=?([qrbn])?$/i.exec(clean);
  if (coords) {
    try {
      const m = load().move({ from: coords[1].toLowerCase(), to: coords[2].toLowerCase(), promotion: coords[3]?.toLowerCase() });
      return { from: m.from, to: m.to, promotion: m.promotion as PieceRole | undefined };
    } catch {
      return null;
    }
  }
  const san = clean.replace(/0/g, "O").replace(/^o-o/i, (c) => c.toUpperCase());
  // People type piece letters in lowercase; "b" could be a pawn on the b-file or a bishop.
  const attempts = /^[kqrn]/.test(san) ? [san[0].toUpperCase() + san.slice(1)] : [san];
  if (san[0] === "b") attempts.push("B" + san.slice(1));
  for (const a of attempts) {
    try {
      const m = load().move(a, { strict: false });
      return { from: m.from, to: m.to, promotion: m.promotion as PieceRole | undefined };
    } catch {
      // try the next reading
    }
  }
  return null;
}

/** A typed square like "e4" or "E4", or null. */
export function parseSquare(text: string): Square | null {
  const m = /^\s*([a-h])\s*([1-8])\s*$/i.exec(text);
  return m ? ((m[1].toLowerCase() + m[2]) as Square) : null;
}
