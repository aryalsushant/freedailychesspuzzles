import type { Square } from "chess.js";
import type { PieceRole } from "@/lib/chess-utils";

const FILES = "abcdefgh";
// board.tsx is a client module, so its pieceSrc can't be called while rendering on the server
const pieceSrc = (c: "w" | "b", t: PieceRole) => `/pieces/${c}${t.toUpperCase()}.svg`;

/**
 * A small static board drawn as SVG, for reference pages. Server-rendered, no
 * JavaScript. `dots` mark squares a piece can go to; `rings` mark captures.
 */
export function Diagram({
  fen,
  dots = [],
  rings = [],
  label,
  className = "",
}: {
  fen: string;
  dots?: Square[];
  rings?: Square[];
  label: string;
  className?: string;
}) {
  const rows = fen.split(" ")[0].split("/");
  const pieces: { x: number; y: number; c: "w" | "b"; t: PieceRole }[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) x += Number(ch);
      else {
        pieces.push({ x, y, c: ch === ch.toUpperCase() ? "w" : "b", t: ch.toLowerCase() as PieceRole });
        x++;
      }
    }
  });
  const xy = (sq: Square) => ({ x: FILES.indexOf(sq[0]), y: 8 - Number(sq[1]) });
  return (
    <svg viewBox="0 0 8 8" role="img" aria-label={label} className={`block w-full rounded-[10px] border-[3px] border-ui ${className}`}>
      {Array.from({ length: 64 }, (_, i) => {
        const x = i % 8;
        const y = Math.floor(i / 8);
        return <rect key={i} x={x} y={y} width={1} height={1} fill={(x + y) % 2 ? "var(--sq-dark)" : "var(--sq-light)"} />;
      })}
      {pieces.map((p) => (
        <image key={`${p.x}${p.y}`} href={pieceSrc(p.c, p.t)} x={p.x + 0.04} y={p.y + 0.04} width={0.92} height={0.92} />
      ))}
      {dots.map((sq) => {
        const { x, y } = xy(sq);
        return <circle key={sq} cx={x + 0.5} cy={y + 0.5} r={0.16} fill="rgb(21 120 27 / 0.75)" />;
      })}
      {rings.map((sq) => {
        const { x, y } = xy(sq);
        return <circle key={sq} cx={x + 0.5} cy={y + 0.5} r={0.45} fill="none" stroke="rgb(190 50 40 / 0.85)" strokeWidth={0.08} />;
      })}
    </svg>
  );
}
