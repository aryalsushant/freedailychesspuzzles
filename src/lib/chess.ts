import { Chess } from "chess.js";
import type { Uci } from "./types";

export type Color = "white" | "black";

/**
 * Stand-in while today's position hasn't arrived from the server (the board is
 * covered then). chess.js rejects a FEN without both kings, so it has them.
 */
export const PLACEHOLDER_FEN = "4k3/8/8/8/8/8/8/4K3 w - - 0 1";

function uciMove(uci: Uci) {
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci.length > 4 ? uci[4] : undefined,
  };
}

export interface PuzzlePosition {
  /** FEN after the opponent's setup move: the position the solver sees. */
  fen: string;
  /** Side the solver plays. */
  toMove: Color;
  /** Setup move, for last-move highlighting. */
  lastMove: Uci;
  /** Setup move in SAN, e.g. "Qxg7". */
  setupSan: string;
}

/** Applies the setup move. Returns null if the data is inconsistent. */
export function puzzlePosition(fen: string, setup: Uci): PuzzlePosition | null {
  try {
    const chess = new Chess(fen);
    const m = chess.move(uciMove(setup));
    return {
      fen: chess.fen(),
      toMove: chess.turn() === "w" ? "white" : "black",
      lastMove: setup,
      setupSan: m.san,
    };
  } catch {
    return null;
  }
}

export interface SanMove {
  /** Full-move number. */
  n: number;
  color: Color;
  san: string;
}

/** Converts the solution line (moves after the setup move) to SAN. */
export function solutionSan(fen: string, setup: Uci, solution: Uci[]): SanMove[] {
  const out: SanMove[] = [];
  try {
    const chess = new Chess(fen);
    chess.move(uciMove(setup));
    for (const uci of solution) {
      const n = chess.moveNumber();
      const color: Color = chess.turn() === "w" ? "white" : "black";
      const m = chess.move(uciMove(uci));
      out.push({ n, color, san: m.san });
    }
  } catch {
    // Keep whatever converted cleanly.
  }
  return out;
}

/** "31...Nh3+ 32. Kg2 Nf4+" */
export function formatLine(moves: SanMove[]): string {
  return moves
    .map((m, i) => {
      if (m.color === "white") return `${m.n}. ${m.san}`;
      return i === 0 ? `${m.n}...${m.san}` : m.san;
    })
    .join(" ");
}

const PIECE_NAMES: Record<string, string> = {
  k: "king",
  q: "queen",
  r: "rook",
  b: "bishop",
  n: "knight",
  p: "pawn",
};

/** Plain-language description of a position, for screen readers. */
export function describePosition(fen: string): string {
  try {
    const chess = new Chess(fen);
    const order = "kqrbnp";
    const side = (c: "w" | "b") =>
      chess
        .board()
        .flat()
        .filter((sq) => sq && sq.color === c)
        .sort((a, b) => order.indexOf(a!.type) - order.indexOf(b!.type))
        .map((sq) => `${PIECE_NAMES[sq!.type]} ${sq!.square}`)
        .join(", ");
    const turn = chess.turn() === "w" ? "White" : "Black";
    return `${turn} to move. White: ${side("w")}. Black: ${side("b")}.`;
  } catch {
    return "Chess position";
  }
}


/** "Sicilian_Defense_Najdorf_Variation" -> "Sicilian Defense: Najdorf Variation" */
export function openingName(tags: string[]): string | null {
  if (!tags.length) return null;
  const family = tags[0];
  const most = tags[tags.length - 1];
  const pretty = (s: string) => s.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  if (most === family) return pretty(family);
  if (most.startsWith(family + "_")) {
    return `${pretty(family)}: ${pretty(most.slice(family.length + 1))}`;
  }
  return pretty(most);
}
