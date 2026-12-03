// Every move that mates on the puzzle's final ply. The server accepts any of
// them, so players aren't punished for a different mate, and nothing about
// mates is taken on the client's word.
import { Chess } from "chess.js";

/** @param {{fen: string, moves: string[], themes: string[]}} p */
export function altMates(p) {
  if (!p.themes.includes("mate")) return null;
  const c = new Chess(p.fen);
  for (const uci of p.moves.slice(0, -1)) {
    c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  }
  const out = [];
  for (const m of c.moves({ verbose: true })) {
    c.move(m);
    if (c.isCheckmate()) out.push(m.from + m.to + (m.promotion ?? ""));
    c.undo();
  }
  return out;
}
