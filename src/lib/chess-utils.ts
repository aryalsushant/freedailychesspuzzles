import { Chess, type Move, type Square } from "chess.js";

export type Color = "white" | "black";
export type PieceRole = "p" | "n" | "b" | "r" | "q" | "k";
export interface BoardPiece {
  square: Square;
  color: "w" | "b";
  type: PieceRole;
}

export const FILES = "abcdefgh";

export function parseUci(uci: string): { from: Square; to: Square; promotion?: PieceRole } {
  return {
    from: uci.slice(0, 2) as Square,
    to: uci.slice(2, 4) as Square,
    promotion: (uci[4] as PieceRole | undefined) || undefined,
  };
}

export function toUci(m: { from: string; to: string; promotion?: string }): string {
  return m.from + m.to + (m.promotion ?? "");
}

/** Applies a UCI move; returns the chess.js Move or null if illegal. */
export function applyUci(chess: Chess, uci: string): Move | null {
  const { from, to, promotion } = parseUci(uci);
  try {
    return chess.move({ from, to, promotion });
  } catch {
    return null;
  }
}

/** Legal destinations per origin square for the side to move. */
export function legalDests(chess: Chess): Map<Square, Square[]> {
  const dests = new Map<Square, Square[]>();
  for (const m of chess.moves({ verbose: true })) {
    const list = dests.get(m.from) ?? [];
    if (!list.includes(m.to)) list.push(m.to);
    dests.set(m.from, list);
  }
  return dests;
}

export function piecesOf(chess: Chess): BoardPiece[] {
  const out: BoardPiece[] = [];
  for (const row of chess.board()) for (const p of row) if (p) out.push({ square: p.square, color: p.color, type: p.type });
  return out;
}

export function sideToMove(chess: Chess): Color {
  return chess.turn() === "w" ? "white" : "black";
}

export function kingInCheck(chess: Chess): Square | null {
  if (!chess.inCheck()) return null;
  const turn = chess.turn();
  for (const row of chess.board()) for (const p of row) if (p && p.type === "k" && p.color === turn) return p.square;
  return null;
}

/** 0..7 file/rank indexes for a square ("a1" -> [0,0]). */
export function squareXY(sq: string): [number, number] {
  return [sq.charCodeAt(0) - 97, sq.charCodeAt(1) - 49];
}

export function xyToSquare(x: number, y: number): Square {
  return (FILES[x] + (y + 1)) as Square;
}

export function isPromotionMove(chess: Chess, from: Square, to: Square): boolean {
  const piece = chess.get(from);
  if (!piece || piece.type !== "p") return false;
  return (piece.color === "w" && to[1] === "8") || (piece.color === "b" && to[1] === "1");
}

/** Converts UCI moves from a FEN to SAN, stopping at the first illegal move. */
export function uciLineToSan(fen: string, ucis: string[]): string[] {
  const c = new Chess(fen);
  const out: string[] = [];
  for (const u of ucis) {
    const m = applyUci(c, u);
    if (!m) break;
    out.push(m.san);
  }
  return out;
}

export type SoundKind = "move" | "capture" | "castle" | "check" | "promote";

export function soundFor(m: Move, chessAfter: Chess): SoundKind {
  if (chessAfter.inCheck()) return "check";
  if (m.isPromotion()) return "promote";
  if (m.isKingsideCastle() || m.isQueensideCastle()) return "castle";
  if (m.isCapture() || m.isEnPassant()) return "capture";
  return "move";
}
