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

/** The "game night" palette, light theme. Keep in sync with globals.css. */
export const OG = {
  paper: "#eef1f8",
  card: "#ffffff",
  ink: "#14152b",
  ink2: "#393d5e",
  muted: "#5a5f7a",
  brand: "#ff5a1f",
  sun: "#ffc83d",
  frame: "#14152b",
  frameCoord: "#9aa6dc",
  light: "#e6eaf6",
  dark: "#8593cc",
  // the light and dark squares under the last-move highlight
  lightLast: "#f5d687",
  darkLast: "#ceb376",
  levels: ["#3ddc97", "#4cc9f0", "#ffc83d", "#ff8a3d", "#ff4d8d", "#2347ff"],
};

type Weight = 700 | 800 | 900;
let fonts: Promise<{ name: string; data: Buffer; weight: Weight; style: "normal" }[]> | null = null;

function loadFonts() {
  if (!fonts) {
    const dir = join(process.cwd(), "assets/fonts");
    const weights: [string, Weight][] = [
      ["Gabarito-Bold.ttf", 700],
      ["Gabarito-ExtraBold.ttf", 800],
      ["Gabarito-Black.ttf", 900],
    ];
    fonts = Promise.all(weights.map(([file]) => readFile(join(dir, file))))
      .then((data) =>
        data.map((d, i) => ({ name: "Gabarito", data: d, weight: weights[i][1], style: "normal" as const })),
      )
      .catch(() => []);
  }
  return fonts;
}

const PIECE_CODE: Record<string, string> = {
  K: "wK", Q: "wQ", R: "wR", B: "wB", N: "wN", P: "wP",
  k: "bK", q: "bQ", r: "bR", b: "bB", n: "bN", p: "bP",
};

const svgSrc = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
const pieceSrc = (code: string) => svgSrc(PIECE_SVG[code]);

/** The logo mark (see components/logo.tsx) as an SVG string. */
export function logoMarkSvg(size: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="${size}" height="${size}"><rect x="2" y="4" width="34" height="34" rx="9" fill="${OG.ink}"/><rect x="2" y="2" width="34" height="34" rx="9" fill="${OG.brand}" stroke="${OG.ink}" stroke-width="2.5"/><rect x="9" y="9" width="9" height="9" rx="2" fill="#fff"/><rect x="20" y="20" width="9" height="9" rx="2" fill="#fff"/><rect x="20" y="9" width="9" height="9" rx="2" fill="${OG.ink}" opacity="0.9"/><rect x="9" y="20" width="9" height="9" rx="2" fill="${OG.ink}" opacity="0.9"/></svg>`;
}

/** A position in the ink tray, coordinates on the frame, like the site's board. */
function Board({ fen, lastMove, size }: { fen: string; lastMove?: string; size: number }) {
  const pad = Math.round(size * 0.045);
  const inner = size - pad * 2 - 6; // minus the 3px border on each side
  const sq = inner / 8;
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
  const coord = { display: "flex", alignItems: "center", justifyContent: "center", color: OG.frameCoord, fontSize: 15, fontWeight: 800 } as const;

  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: size,
        height: size,
        padding: pad,
        borderRadius: 30,
        background: OG.frame,
        border: `3px solid ${OG.ink}`,
        boxShadow: `10px 10px 0 ${OG.ink}`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: size / 3,
          top: 0,
          width: size / 3,
          height: 8,
          borderRadius: 4,
          background: OG.levels[0],
        }}
      />
      {/* files along the bottom of the frame */}
      <div style={{ position: "absolute", left: pad, bottom: 0, width: inner, height: pad, display: "flex" }}>
        {cols.map((c) => (
          <div key={c} style={{ ...coord, width: sq }}>
            {"abcdefgh"[c]}
          </div>
        ))}
      </div>
      {/* ranks along the left */}
      <div style={{ position: "absolute", left: 0, top: pad, width: pad, height: inner, display: "flex", flexDirection: "column" }}>
        {rows.map((r) => (
          <div key={r} style={{ ...coord, height: sq }}>
            {String(8 - r)}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: inner, height: inner, borderRadius: 10, overflow: "hidden" }}>
        {rows.map((r) => (
          <div key={r} style={{ display: "flex", flexDirection: "row" }}>
            {cols.map((c) => {
              const name = "abcdefgh"[c] + (8 - r);
              const isDark = (r + c) % 2 === 1;
              const last = hl.has(name);
              const bg = isDark ? (last ? OG.darkLast : OG.dark) : last ? OG.lightLast : OG.light;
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
    </div>
  );
}

/**
 * The share card: headline and date on the left, the set's first puzzle on the
 * right (position after the setup move, never the solution).
 */
export async function renderSetCard(set: DailySet | null, opts: { headline: string; kicker?: string }) {
  const p = set?.puzzles[0];
  const pos = p?.fen && p.setup ? puzzlePosition(p.fen, p.setup) : null;
  const boardSize = 500;
  const chip = {
    display: "flex",
    alignItems: "center",
    height: 44,
    padding: "0 18px",
    borderRadius: 22,
    border: `3px solid ${OG.ink}`,
    fontSize: 22,
    fontWeight: 800,
  } as const;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: OG.paper,
          color: OG.ink,
          fontFamily: "Gabarito",
          padding: "56px 64px 56px 60px",
          gap: 56,
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, height: "100%", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={svgSrc(logoMarkSvg(48))} width={48} height={48} alt="" />
            <div style={{ display: "flex", fontSize: 32, fontWeight: 800, letterSpacing: -1 }}>
              <span>freedaily</span>
              <span style={{ color: OG.brand }}>chess</span>
              <span>puzzles</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {set && <div style={{ ...chip, background: OG.sun }}>No. {set.number}</div>}
              {opts.kicker && <div style={{ ...chip, background: OG.card }}>{opts.kicker}</div>}
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 22,
                fontSize: 72,
                fontWeight: 900,
                lineHeight: 0.95,
                letterSpacing: -2.5,
              }}
            >
              {opts.headline}
            </div>
            {set && (
              <div style={{ display: "flex", marginTop: 20, fontSize: 28, fontWeight: 700, color: OG.ink2 }}>
                {formatLongDate(set.day)}
              </div>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", gap: 6 }}>
              {OG.levels.map((c, i) => (
                <div
                  key={c}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 34,
                    height: 34,
                    borderRadius: 9,
                    border: `3px solid ${OG.ink}`,
                    background: c,
                    color: i === 5 ? "#fff" : OG.ink,
                    fontSize: 17,
                    fontWeight: 900,
                    boxShadow: `0 3px 0 ${OG.ink}`,
                  }}
                >
                  {String(i + 1)}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", fontSize: 21, fontWeight: 800, color: OG.ink2 }}>{SITE.domain}</div>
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

const ICON = {
  check: '<path d="M5 12.5l4.5 4.5L19 7.5" />',
  cross: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />',
  dash: '<path d="M7 12h10" />',
};
const iconSvg = (path: string, color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;

const ogChip = {
  display: "flex",
  alignItems: "center",
  height: 44,
  padding: "0 18px",
  borderRadius: 22,
  border: `3px solid ${OG.ink}`,
  fontSize: 22,
  fontWeight: 800,
} as const;

/**
 * The card behind a shared result link: score, time and the six outcome
 * tiles in the level colours. Spoiler-free, like the text grid.
 */
export async function renderResultCard(r: {
  number: number;
  day: string;
  outcomes: ("clean" | "assisted" | "failed" | "open")[];
  seconds: number;
  streak: number | null;
}) {
  const solved = r.outcomes.filter((o) => o === "clean" || o === "assisted").length;
  const flawless = r.outcomes.every((o) => o === "clean");
  const s = r.seconds;
  const mm = String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, "0");
  const time = `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ""}${mm}:${String(s % 60).padStart(2, "0")}`;
  const tile = 150;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          background: OG.paper,
          color: OG.ink,
          fontFamily: "Gabarito",
          padding: "56px 64px",
          gap: 56,
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, height: "100%", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={svgSrc(logoMarkSvg(48))} width={48} height={48} alt="" />
            <div style={{ display: "flex", fontSize: 32, fontWeight: 800, letterSpacing: -1 }}>
              <span>freedaily</span>
              <span style={{ color: OG.brand }}>chess</span>
              <span>puzzles</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ ...ogChip, background: OG.sun }}>No. {r.number}</div>
              {r.streak ? <div style={{ ...ogChip, background: OG.card }}>{r.streak}-day streak</div> : null}
            </div>
            <div style={{ display: "flex", marginTop: 22, fontSize: 96, fontWeight: 900, lineHeight: 0.9, letterSpacing: -3 }}>
              {flawless ? "Flawless" : `${solved} / 6 solved`}
            </div>
            <div style={{ display: "flex", marginTop: 18, fontSize: 64, fontWeight: 800, color: OG.ink2, letterSpacing: -1 }}>
              {time}
            </div>
            <div style={{ display: "flex", marginTop: 14, fontSize: 26, fontWeight: 700, color: OG.muted }}>
              {formatLongDate(r.day)}
            </div>
          </div>

          <div style={{ display: "flex", fontSize: 24, fontWeight: 800, color: OG.ink2 }}>Can you beat it? {SITE.domain}</div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", width: tile * 2 + 24, gap: 24 }}>
          {r.outcomes.map((o, i) => {
            const bg = o === "failed" ? "#e5364b" : o === "open" ? OG.card : OG.levels[i];
            const fg = o === "failed" || (i === 5 && o !== "open") ? "#ffffff" : OG.ink;
            const icon = o === "failed" ? ICON.cross : o === "open" ? ICON.dash : ICON.check;
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  position: "relative",
                  alignItems: "center",
                  justifyContent: "center",
                  width: tile,
                  height: Math.round(tile * 0.62),
                  borderRadius: 22,
                  border: `4px solid ${OG.ink}`,
                  background: bg,
                  boxShadow: `0 6px 0 ${OG.ink}`,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={svgSrc(iconSvg(icon, fg))} width={52} height={52} alt="" />
                {o === "assisted" ? (
                  <div
                    style={{
                      display: "flex",
                      position: "absolute",
                      top: -12,
                      right: -12,
                      width: 30,
                      height: 30,
                      borderRadius: 15,
                      border: `4px solid ${OG.ink}`,
                      background: OG.sun,
                    }}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
