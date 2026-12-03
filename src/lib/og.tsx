import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { PIECE_SVG } from "./piece-svg";
import { puzzlePosition } from "./chess";
import { SITE } from "./site";
import { formatLongDate } from "./date";
import type { DailySet } from "./types";

export const OG_SIZE = { width: 1200, height: 630 };

const C = {
  paper: "#f3efe6",
  paper2: "#ebe5d8",
  ink: "#1d1b17",
  ink2: "#4a463e",
  muted: "#7a7468",
  line: "#d9d2c3",
  accent: "#2f6b4b",
  light: "#ece6d6",
  dark: "#8fa27a",
  lightLast: "#e1cc87",
  darkLast: "#b3aa59",
};

let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 600; style: "normal" }[]> | null = null;

function loadFonts() {
  if (!fonts) {
    const dir = join(process.cwd(), "assets/fonts");
    fonts = Promise.all([
      readFile(join(dir, "Fraunces-Medium.ttf")),
      readFile(join(dir, "InstrumentSans-Medium.ttf")),
      readFile(join(dir, "InstrumentSans-SemiBold.ttf")),
    ])
      .then(([display, body, bodyBold]) => [
        { name: "Fraunces", data: display, weight: 500 as const, style: "normal" as const },
        { name: "Instrument Sans", data: body, weight: 500 as const, style: "normal" as const },
        { name: "Instrument Sans", data: bodyBold, weight: 600 as const, style: "normal" as const },
      ])
      .catch(() => []);
  }
  return fonts;
}

const PIECE_CODE: Record<string, string> = {
  K: "wK", Q: "wQ", R: "wR", B: "wB", N: "wN", P: "wP",
  k: "bK", q: "bQ", r: "bR", b: "bB", n: "bN", p: "bP",
};

const pieceSrc = (code: string) =>
  `data:image/svg+xml;base64,${Buffer.from(PIECE_SVG[code]).toString("base64")}`;

function Board({ fen, lastMove, size }: { fen: string; lastMove?: string; size: number }) {
  const sq = size / 8;
  const flip = fen.split(" ")[1] === "b";
  const grid: (string | null)[][] = fen
    .split(" ")[0]
    .split("/")
    .map((row) => {
      const out: (string | null)[] = [];
      for (const ch of row) {
        if (ch >= "1" && ch <= "8") for (let i = 0; i < Number(ch); i++) out.push(null);
        else out.push(PIECE_CODE[ch] ?? null);
      }
      return out;
    });
  const hl = new Set(lastMove ? [lastMove.slice(0, 2), lastMove.slice(2, 4)] : []);
  const rows = Array.from({ length: 8 }, (_, i) => (flip ? 7 - i : i)); // index into grid (0 = rank 8)
  const cols = Array.from({ length: 8 }, (_, i) => (flip ? 7 - i : i));

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: size,
        height: size,
        borderRadius: 6,
        overflow: "hidden",
        boxShadow: "0 30px 60px -30px rgba(29,27,23,0.55), 0 2px 0 rgba(29,27,23,0.08)",
      }}
    >
      {rows.map((r) => (
        <div key={r} style={{ display: "flex", flexDirection: "row" }}>
          {cols.map((c) => {
            const name = "abcdefgh"[c] + (8 - r);
            const isDark = (r + c) % 2 === 1;
            const last = hl.has(name);
            const bg = isDark ? (last ? C.darkLast : C.dark) : last ? C.lightLast : C.light;
            const piece = grid[r]?.[c];
            return (
              <div key={c} style={{ display: "flex", width: sq, height: sq, background: bg }}>
                {piece && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={pieceSrc(piece)} width={sq} height={sq} alt="" />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Mark({ size }: { size: number }) {
  const u = size / 32;
  const cell = (x: number, y: number, fill: string) => (
    <div
      style={{
        position: "absolute",
        left: x * u,
        top: y * u,
        width: 10 * u,
        height: 10 * u,
        borderRadius: 1.5 * u,
        background: fill,
      }}
    />
  );
  return (
    <div style={{ display: "flex", position: "relative", width: size, height: size, borderRadius: 7 * u, background: C.ink }}>
      {cell(5, 5, C.paper)}
      {cell(15, 15, C.paper)}
      {cell(15, 5, C.dark)}
      {cell(5, 15, C.dark)}
      <div
        style={{
          position: "absolute",
          left: 18.6 * u,
          top: 8.6 * u,
          width: 4.8 * u,
          height: 4.8 * u,
          borderRadius: 2.4 * u,
          background: C.paper,
        }}
      />
    </div>
  );
}

/**
 * The share card: headline and date on the left, the set's first puzzle on the
 * right (position after the setup move, never the solution).
 */
export async function renderSetCard(set: DailySet | null, opts: { headline: string; kicker?: string }) {
  const p = set?.puzzles[0];
  const pos = p ? puzzlePosition(p.fen, p.setup) : null;
  const boardSize = 510;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: C.paper,
          color: C.ink,
          fontFamily: "Instrument Sans",
          padding: 60,
          gap: 56,
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, height: "100%", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Mark size={40} />
            <div style={{ display: "flex", fontFamily: "Fraunces", fontSize: 28, letterSpacing: -0.3 }}>
              free daily chess puzzles
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            {opts.kicker && (
              <div
                style={{
                  display: "flex",
                  fontSize: 22,
                  fontWeight: 600,
                  letterSpacing: 3,
                  textTransform: "uppercase",
                  color: C.accent,
                }}
              >
                {opts.kicker}
              </div>
            )}
            <div
              style={{
                display: "flex",
                marginTop: 18,
                fontFamily: "Fraunces",
                fontSize: 66,
                lineHeight: 1.04,
                letterSpacing: -1.5,
              }}
            >
              {opts.headline}
            </div>
            {set && (
              <div style={{ display: "flex", marginTop: 22, fontSize: 26, color: C.ink2 }}>
                No. {set.number} · {formatLongDate(set.day)}
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderTop: `2px solid ${C.line}`,
              paddingTop: 20,
              fontSize: 20,
              whiteSpace: "nowrap",
              color: C.muted,
            }}
          >
            <div style={{ display: "flex" }}>
              {pos ? `Puzzle 1 · ${pos.toMove === "white" ? "White" : "Black"} to move` : "Beginner to master"}
            </div>
            <div style={{ display: "flex", color: C.ink2, fontWeight: 600 }}>{SITE.domain}</div>
          </div>
        </div>

        {pos ? (
          <Board fen={pos.fen} lastMove={pos.lastMove} size={boardSize} />
        ) : (
          <Board fen="r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3" size={boardSize} />
        )}
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
