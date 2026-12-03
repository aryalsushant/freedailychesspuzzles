import type { Color } from "@/lib/chess";

const SQ = 45; // matches the piece symbols' viewBox
const B = SQ * 8; // board edge
const PAD = 14; // tray width, matching the interactive board's 3.6%
const W = B + PAD * 2;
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
  /** Coordinates on the frame. */
  coords?: boolean;
  /** Colour of the stripe on top of the frame, e.g. the level colour. */
  accent?: string;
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
 * sprite, so a page full of diagrams stays light. Drawn in the same ink tray
 * as the interactive board, with coordinates on the frame.
 */
export function StaticBoard({ fen, orientation, lastMove, coords = true, accent, label, className }: StaticBoardProps) {
  const toMove: Color = fen.split(" ")[1] === "b" ? "black" : "white";
  const flip = (orientation ?? toMove) === "black";
  const xy = (file: number, rank: number) =>
    flip ? [PAD + (7 - file) * SQ, PAD + rank * SQ] : [PAD + file * SQ, PAD + (7 - rank) * SQ];

  const dark: [number, number][] = [];
  for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) if ((f + r) % 2 === 0) dark.push([f, r]);

  const highlights = lastMove
    ? [lastMove.slice(0, 2), lastMove.slice(2, 4)].map(squareOf).filter((s): s is [number, number] => !!s)
    : [];

  const files = flip ? [...FILES].reverse() : [...FILES];
  const ranks = flip ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  // ids must be unique per page; the position and orientation make a good key
  const clip = `sb-${fen.split(" ")[0].replace(/\//g, "-")}${flip ? "-f" : ""}${lastMove ?? ""}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${W}`}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ display: "block", width: "100%", height: "auto", borderRadius: `${(18 / W) * 100}%` }}
    >
      <defs>
        <clipPath id={clip}>
          <rect x={PAD} y={PAD} width={B} height={B} rx={4} />
        </clipPath>
      </defs>
      <rect
        x={1.5}
        y={1.5}
        width={W - 3}
        height={W - 3}
        rx={16.5}
        strokeWidth={3}
        style={{ fill: "var(--frame)", stroke: "var(--edge)" }}
      />
      {accent && <rect x={W / 3} y={1.5} width={W / 3} height={4} rx={2} style={{ fill: accent }} />}
      <g clipPath={`url(#${clip})`}>
        <rect x={PAD} y={PAD} width={B} height={B} style={{ fill: "var(--sq-light)" }} />
        {dark.map(([f, r]) => {
          const [x, y] = xy(f, r);
          return <rect key={`${f}${r}`} x={x} y={y} width={SQ} height={SQ} style={{ fill: "var(--sq-dark)" }} />;
        })}
        {highlights.map(([f, r]) => {
          const [x, y] = xy(f, r);
          return <rect key={`h${f}${r}`} x={x} y={y} width={SQ} height={SQ} style={{ fill: "var(--sq-last)" }} />;
        })}
      </g>
      {coords && (
        <g
          fontSize={10.5}
          fontWeight={700}
          textAnchor="middle"
          dominantBaseline="central"
          style={{ fontFamily: "var(--font-mono), ui-monospace, monospace", fill: "var(--frame-coord)" }}
        >
          {files.map((f, i) => (
            <text key={`f${f}`} x={PAD + i * SQ + SQ / 2} y={W - PAD / 2}>
              {f}
            </text>
          ))}
          {ranks.map((r, i) => (
            <text key={`r${r}`} x={PAD / 2} y={PAD + i * SQ + SQ / 2}>
              {r}
            </text>
          ))}
        </g>
      )}
      {parsePlacement(fen).map(([f, r, code]) => {
        const [x, y] = xy(f, r);
        return <use key={`p${f}${r}`} href={`/pieces/sprite.svg#${code}`} x={x} y={y} width={SQ} height={SQ} />;
      })}
    </svg>
  );
}
