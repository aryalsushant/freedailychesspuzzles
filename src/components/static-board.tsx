import type { Color } from "@/lib/chess";

const SQ = 45; // matches the piece symbols' viewBox
const FILES = "abcdefgh";
const PIECE_CODE: Record<string, string> = {
  K: "wK", Q: "wQ", R: "wR", B: "wB", N: "wN", P: "wP",
  k: "bK", q: "bQ", r: "bR", b: "bB", n: "bN", p: "bP",
};

export interface StaticBoardProps {
  /** FEN or just its piece-placement field. */
  fen: string;
  /** Side shown at the bottom. Defaults to the side to move. */
  orientation?: Color;
  /** UCI move to highlight, e.g. "e2e4". */
  lastMove?: string | null;
  coords?: boolean;
  /** Accessible description; the board is decorative without it. */
  label?: string;
  className?: string;
}

/** Parses the placement field into [file, rank, code] triples (rank 0 = 1st rank). */
function parsePlacement(fen: string): [number, number, string][] {
  const out: [number, number, string][] = [];
  const rows = fen.split(" ")[0].split("/");
  rows.forEach((row, i) => {
    const rank = 7 - i;
    let file = 0;
    for (const ch of row) {
      if (ch >= "1" && ch <= "8") file += Number(ch);
      else {
        const code = PIECE_CODE[ch];
        if (code && file < 8) out.push([file, rank, code]);
        file++;
      }
    }
  });
  return out;
}

function squareOf(name: string): [number, number] | null {
  const f = FILES.indexOf(name[0]);
  const r = Number(name[1]) - 1;
  return f < 0 || !(r >= 0 && r < 8) ? null : [f, r];
}

/**
 * Server-rendered board diagram: a single SVG that references the piece
 * sprite, so a page full of diagrams stays light.
 */
export function StaticBoard({ fen, orientation, lastMove, coords = true, label, className }: StaticBoardProps) {
  const toMove: Color = fen.split(" ")[1] === "b" ? "black" : "white";
  const flip = (orientation ?? toMove) === "black";
  const xy = (file: number, rank: number) =>
    flip ? [(7 - file) * SQ, rank * SQ] : [file * SQ, (7 - rank) * SQ];

  const dark: [number, number][] = [];
  for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) if ((f + r) % 2 === 0) dark.push([f, r]);

  const highlights = lastMove
    ? [lastMove.slice(0, 2), lastMove.slice(2, 4)].map(squareOf).filter((s): s is [number, number] => !!s)
    : [];

  const bottomRank = flip ? 7 : 0;
  const leftFile = flip ? 7 : 0;
  const coordFill = (f: number, r: number) =>
    (f + r) % 2 === 0 ? "var(--sq-dark-coord)" : "var(--sq-light-coord)";

  return (
    <svg
      viewBox={`0 0 ${SQ * 8} ${SQ * 8}`}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ display: "block", width: "100%", height: "auto" }}
    >
      <rect width={SQ * 8} height={SQ * 8} style={{ fill: "var(--sq-light)" }} />
      {dark.map(([f, r]) => {
        const [x, y] = xy(f, r);
        return <rect key={`${f}${r}`} x={x} y={y} width={SQ} height={SQ} style={{ fill: "var(--sq-dark)" }} />;
      })}
      {highlights.map(([f, r]) => {
        const [x, y] = xy(f, r);
        return <rect key={`h${f}${r}`} x={x} y={y} width={SQ} height={SQ} style={{ fill: "var(--sq-last)" }} />;
      })}
      {coords && (
        <g fontSize={8.5} fontWeight={600} style={{ fontFamily: "var(--font-body), system-ui, sans-serif" }}>
          {Array.from({ length: 8 }, (_, f) => {
            const [x, y] = xy(f, bottomRank);
            return (
              <text key={`f${f}`} x={x + SQ - 2.5} y={y + SQ - 3} textAnchor="end" style={{ fill: coordFill(f, bottomRank) }}>
                {FILES[f]}
              </text>
            );
          })}
          {Array.from({ length: 8 }, (_, r) => {
            const [x, y] = xy(leftFile, r);
            return (
              <text key={`r${r}`} x={x + 2.5} y={y + 9.5} style={{ fill: coordFill(leftFile, r) }}>
                {r + 1}
              </text>
            );
          })}
        </g>
      )}
      {parsePlacement(fen).map(([f, r, code]) => {
        const [x, y] = xy(f, r);
        return <use key={`p${f}${r}`} href={`/pieces/sprite.svg#${code}`} x={x} y={y} width={SQ} height={SQ} />;
      })}
    </svg>
  );
}
