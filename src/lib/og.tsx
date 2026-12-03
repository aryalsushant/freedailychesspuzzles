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

/** Share-image palette, light theme. Keep in sync with globals.css. */
export const OG = {
  paper: "#ffffff",
  line: "#d3d6da",
  ink: "#121213",
  ink2: "#3a3a3c",
  muted: "#646468",
  good: "#538d4e",
  warn: "#c9b458",
  grey: "#878a8c",
  brand: "#ff5a1f",
  // the board, logo and footer keep the original look
  edge: "#14152b",
  frame: "#14152b",
  frameCoord: "#9aa6dc",
  light: "#e6eaf6",
  dark: "#8593cc",
  // the light and dark squares under the last-move highlight
  lightLast: "#f5d687",
  darkLast: "#ceb376",
  levels: ["#3ddc97", "#4cc9f0", "#ffc83d", "#ff8a3d", "#ff4d8d", "#2347ff"],
};

type Font = { name: string; data: Buffer; weight: 400 | 600 | 700 | 800; style: "normal" };
let fonts: Promise<Font[]> | null = null;

/** Libre Franklin for text, Zilla Slab for titles, Gabarito for the wordmark, as on the site. */
function loadFonts() {
  if (!fonts) {
    const dir = join(process.cwd(), "assets/fonts");
    const files: [string, string, Font["weight"]][] = [
      ["LibreFranklin-Regular.woff", "Libre Franklin", 400],
      ["LibreFranklin-SemiBold.woff", "Libre Franklin", 600],
      ["ZillaSlab-Bold.woff", "Zilla Slab", 700],
      ["Gabarito-ExtraBold.ttf", "Gabarito", 800],
    ];
    fonts = Promise.all(files.map(([file]) => readFile(join(dir, file))))
      .then((data) => data.map((d, i) => ({ name: files[i][1], data: d, weight: files[i][2], style: "normal" as const })))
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
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="${size}" height="${size}"><rect x="2" y="4" width="34" height="34" rx="9" fill="${OG.edge}"/><rect x="2" y="2" width="34" height="34" rx="9" fill="${OG.brand}" stroke="${OG.edge}" stroke-width="2.5"/><rect x="9" y="9" width="9" height="9" rx="2" fill="#fff"/><rect x="20" y="20" width="9" height="9" rx="2" fill="#fff"/><rect x="20" y="9" width="9" height="9" rx="2" fill="${OG.edge}" opacity="0.9"/><rect x="9" y="20" width="9" height="9" rx="2" fill="${OG.edge}" opacity="0.9"/></svg>`;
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
  const coord = { display: "flex", alignItems: "center", justifyContent: "center", color: OG.frameCoord, fontSize: 15, fontWeight: 600 } as const;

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
        border: `3px solid ${OG.edge}`,
        boxShadow: `10px 10px 0 ${OG.edge}`,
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

function Wordmark() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={svgSrc(logoMarkSvg(44))} width={44} height={44} alt="" />
      <div style={{ display: "flex", fontFamily: "Gabarito", fontSize: 30, fontWeight: 800, letterSpacing: -1 }}>
        <span>freedaily</span>
        <span style={{ color: OG.brand }}>chess</span>
        <span>puzzles</span>
      </div>
    </div>
  );
}

const frame = {
  display: "flex",
  width: "100%",
  height: "100%",
  background: OG.paper,
  color: OG.ink,
  fontFamily: "Libre Franklin",
  padding: "56px 64px",
  gap: 56,
  alignItems: "center",
} as const;

/**
 * The share card: title and date on the left, the set's first puzzle on the
 * right (position after the setup move, never the solution). Today's
 * positions are hidden until played, so today's card shows a stock opening.
 */
export async function renderSetCard(set: DailySet | null, opts: { headline: string; kicker?: string }) {
  const p = set?.puzzles[0];
  const pos = p?.fen && p.setup ? puzzlePosition(p.fen, p.setup) : null;

  return new ImageResponse(
    (
      <div style={frame}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, height: "100%", justifyContent: "space-between" }}>
          <Wordmark />

          <div style={{ display: "flex", flexDirection: "column" }}>
            {(set || opts.kicker) && (
              <div style={{ display: "flex", fontSize: 26, fontWeight: 600, color: OG.muted }}>
                {[set && `No. ${set.number}`, opts.kicker].filter(Boolean).join(" · ")}
              </div>
            )}
            <div style={{ display: "flex", marginTop: 14, fontFamily: "Zilla Slab", fontSize: 72, fontWeight: 700, lineHeight: 1 }}>
              {opts.headline}
            </div>
            {set && (
              <div style={{ display: "flex", marginTop: 18, fontSize: 30, color: OG.ink2 }}>{formatLongDate(set.day)}</div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: 10 }}>
              {OG.levels.map((c) => (
                <div key={c} style={{ display: "flex", width: 16, height: 16, borderRadius: 8, background: c }} />
              ))}
            </div>
            <div style={{ display: "flex", fontSize: 22, fontWeight: 600, color: OG.muted }}>{SITE.domain}</div>
          </div>
        </div>

        <Board
          fen={pos?.fen ?? "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3"}
          lastMove={pos?.lastMove}
          size={500}
        />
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
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;

/** Tile colours, as in the player: green solved, yellow with help, grey shown, blank not played. */
const TILE = {
  clean: { bg: OG.good, fg: "#ffffff", icon: ICON.check },
  assisted: { bg: OG.warn, fg: "#ffffff", icon: ICON.check },
  failed: { bg: OG.grey, fg: "#ffffff", icon: ICON.cross },
  open: { bg: OG.paper, fg: OG.grey, icon: ICON.dash },
} as const;

/**
 * The card behind a shared result link: score, time and the six outcome
 * tiles. Spoiler-free, like the text grid.
 */
export async function renderResultCard(r: {
  number: number;
  day: string;
  outcomes: ("clean" | "assisted" | "failed" | "open")[];
  seconds: number;
  streak: number | null;
}) {
  const solved = r.outcomes.filter((o) => o === "clean" || o === "assisted").length;
  const s = r.seconds;
  const mm = String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, "0");
  const time = `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ""}${mm}:${String(s % 60).padStart(2, "0")}`;
  const tile = 132;

  return new ImageResponse(
    (
      <div style={frame}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, height: "100%", justifyContent: "space-between" }}>
          <Wordmark />

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 26, fontWeight: 600, color: OG.muted }}>
              No. {r.number} · {formatLongDate(r.day)}
            </div>
            <div style={{ display: "flex", marginTop: 14, fontFamily: "Zilla Slab", fontSize: 88, fontWeight: 700, lineHeight: 1 }}>
              {`${solved} of 6 solved`}
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 28, marginTop: 18 }}>
              <div style={{ display: "flex", fontSize: 60, fontWeight: 600 }}>{time}</div>
              {r.streak ? (
                <div style={{ display: "flex", fontSize: 28, color: OG.ink2 }}>{`Streak: ${r.streak} days`}</div>
              ) : null}
            </div>
          </div>

          <div style={{ display: "flex", fontSize: 22, fontWeight: 600, color: OG.muted }}>{SITE.domain}</div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", width: tile * 2 + 16, gap: 16 }}>
          {r.outcomes.map((o, i) => {
            const t = TILE[o];
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  width: tile,
                  height: tile,
                  borderRadius: 10,
                  background: t.bg,
                  border: o === "open" ? `3px solid ${OG.line}` : "none",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={svgSrc(iconSvg(t.icon, t.fg))} width={56} height={56} alt="" />
                <div style={{ display: "flex", marginTop: 6, width: 40, height: 6, borderRadius: 3, background: OG.levels[i] }} />
              </div>
            );
          })}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
