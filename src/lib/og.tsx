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
  paper: "#e3e6ea",
  card: "#ffffff",
  ui: "#2c2e33",
  uiInner: "#d8dbe0",
  well: "#e9ebee",
  line: "#d3d6da",
  ink: "#1d1e21",
  ink2: "#3b3d42",
  muted: "#676a71",
  good: "#4f9a48",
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

type Font = { name: string; data: Buffer; weight: 400 | 500 | 700 | 800; style: "normal" };
let fonts: Promise<Font[]> | null = null;

/** Rubik for text, Lilita One for titles and numbers, Gabarito for the wordmark, as on the site. */
function loadFonts() {
  if (!fonts) {
    const dir = join(process.cwd(), "assets/fonts");
    const files: [string, string, Font["weight"]][] = [
      ["Rubik-400.woff", "Rubik", 400],
      ["Rubik-500.woff", "Rubik", 500],
      ["Rubik-700.woff", "Rubik", 700],
      ["LilitaOne-Regular.woff", "Lilita One", 400],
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
  const coord = { display: "flex", alignItems: "center", justifyContent: "center", color: OG.frameCoord, fontSize: 15, fontWeight: 500 } as const;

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
  fontFamily: "Rubik",
  padding: "48px 60px 56px",
  gap: 52,
  alignItems: "center",
} as const;

const display = { fontFamily: "Lilita One", fontWeight: 400 } as const;

/** The site's framed panel: dark frame, inner rule, a ledge under it, and a title plaque on the top edge. */
function Panel({ title, go, children }: { title: string; go?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", position: "relative", marginTop: 26, borderRadius: 22, background: OG.ui, paddingBottom: 7 }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          borderRadius: 22,
          border: `4px solid ${OG.ui}`,
          background: OG.card,
          padding: 6,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            borderRadius: 14,
            border: `3px solid ${OG.uiInner}`,
            padding: "46px 30px 28px",
          }}
        >
          {children}
        </div>
      </div>
      <div style={{ position: "absolute", top: -26, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            ...display,
            display: "flex",
            padding: "8px 26px 10px",
            borderRadius: 12,
            border: `4px solid ${OG.ui}`,
            background: go ? OG.good : "#45484f",
            boxShadow: `0 5px 0 ${OG.ui}`,
            color: "#fff",
            fontSize: 30,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          {title}
        </div>
      </div>
    </div>
  );
}

/** A framed slab like the level tiles on the start screen. */
function Slab({ size, bg, border, children }: { size: number; bg: string; border?: string; children?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", borderRadius: size * 0.2, background: OG.ui, paddingBottom: 5 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: size,
          height: size,
          borderRadius: size * 0.2,
          border: `3px solid ${border ?? OG.ui}`,
          background: bg,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * The share card: title and date on the left, the set's first puzzle on the
 * right (position after the setup move, never the solution). Today's
 * positions are hidden until played, so today's card shows a stock opening.
 */
export async function renderSetCard(set: DailySet | null, opts: { headline: string; kicker?: string }) {
  const p = set?.puzzles[0];
  const pos = p?.fen && p.setup ? puzzlePosition(p.fen, p.setup) : null;
  const plaque = set ? `No. ${set.number}` : (opts.kicker ?? "Daily set");
  // the day pages already put the date in the headline
  const long = set ? formatLongDate(set.day) : null;
  const dateLine = long && !opts.headline.includes(long.split(", ")[1] ?? long) ? long : null;

  return new ImageResponse(
    (
      <div style={frame}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, height: "100%", justifyContent: "space-between" }}>
          <Wordmark />

          <Panel title={plaque}>
            <div style={{ ...display, display: "flex", fontSize: 62, lineHeight: 1.05, color: OG.ink }}>{opts.headline}</div>
            {dateLine && (
              <div style={{ display: "flex", marginTop: 14, fontSize: 28, fontWeight: 500, color: OG.ink2 }}>{dateLine}</div>
            )}
            <div style={{ display: "flex", gap: 10, marginTop: 26 }}>
              {OG.levels.map((c, i) => (
                <Slab key={c} size={44} bg={c}>
                  <div style={{ ...display, display: "flex", fontSize: 24, color: "#fff" }}>{String(i + 1)}</div>
                </Slab>
              ))}
            </div>
          </Panel>

          <div style={{ display: "flex", fontSize: 22, fontWeight: 500, color: OG.muted }}>{SITE.domain}</div>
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
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;

/** Tile colours, as in the player: green solved, yellow with help, grey shown, blank not played. */
const TILE = {
  clean: { bg: OG.good, fg: "#ffffff", icon: ICON.check },
  assisted: { bg: OG.warn, fg: "#ffffff", icon: ICON.check },
  failed: { bg: OG.grey, fg: "#ffffff", icon: ICON.cross },
  open: { bg: OG.well, fg: OG.grey, icon: ICON.dash },
} as const;

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        flex: 1,
        padding: "12px 8px 10px",
        borderRadius: 14,
        border: `3px solid ${OG.uiInner}`,
        background: OG.well,
      }}
    >
      <div style={{ ...display, display: "flex", fontSize: 50, lineHeight: 1, color: OG.ink }}>{value}</div>
      <div style={{ ...display, display: "flex", marginTop: 6, fontSize: 18, letterSpacing: 1, color: OG.muted, textTransform: "uppercase" }}>
        {label}
      </div>
    </div>
  );
}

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
  const tile = 128;

  return new ImageResponse(
    (
      <div style={frame}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, height: "100%", justifyContent: "space-between" }}>
          <Wordmark />

          <Panel title={`No. ${r.number}`} go={solved === 6}>
            <div style={{ display: "flex", gap: 12 }}>
              <Stat label="Solved" value={`${solved}/6`} />
              <Stat label="Time" value={time} />
              {r.streak ? <Stat label="Streak" value={String(r.streak)} /> : null}
            </div>
            <div style={{ display: "flex", marginTop: 18, fontSize: 26, fontWeight: 500, color: OG.ink2 }}>{formatLongDate(r.day)}</div>
          </Panel>

          <div style={{ display: "flex", fontSize: 22, fontWeight: 500, color: OG.muted }}>{SITE.domain}</div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", width: tile * 2 + 6 * 2 + 20, gap: 20 }}>
          {r.outcomes.map((o, i) => {
            const t = TILE[o];
            return (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <Slab size={tile} bg={t.bg}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={svgSrc(iconSvg(t.icon, t.fg))} width={64} height={64} alt="" />
                </Slab>
                <div style={{ display: "flex", marginTop: 8, width: 48, height: 7, borderRadius: 4, background: OG.levels[i] }} />
              </div>
            );
          })}
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}

/** A unit colour from the curriculum ("var(--lvl-3)", "var(--brand)") as a hex for the card. */
export function ogColor(cssVar: string): string {
  const lvl = /--lvl-(\d)/.exec(cssVar);
  if (lvl) return OG.levels[Number(lvl[1]) - 1] ?? OG.good;
  if (cssVar.includes("--brand")) return OG.brand;
  return OG.good;
}

/** The card for Noob Mode pages: plaque, title and blurb on the left, a lesson position on the right. */
export async function renderLessonCard(opts: { plaque: string; headline: string; sub: string; fen: string; color: string; progress: number }) {
  return new ImageResponse(
    (
      <div style={frame}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, height: "100%", justifyContent: "space-between" }}>
          <Wordmark />
          <Panel title={opts.plaque} go>
            <div style={{ ...display, display: "flex", fontSize: 60, lineHeight: 1.05, color: OG.ink }}>{opts.headline}</div>
            <div style={{ display: "flex", marginTop: 14, fontSize: 28, fontWeight: 500, lineHeight: 1.3, color: OG.ink2 }}>{opts.sub}</div>
            <div style={{ display: "flex", marginTop: 24, height: 14, borderRadius: 7, background: OG.ui, padding: 3 }}>
              <div style={{ display: "flex", width: `${Math.round(Math.min(1, Math.max(0.06, opts.progress)) * 100)}%`, borderRadius: 5, background: opts.color }} />
            </div>
          </Panel>
          <div style={{ display: "flex", fontSize: 22, fontWeight: 500, color: OG.muted }}>{SITE.domain}/learn</div>
        </div>
        {/* lesson boards are always seen from White's side */}
        <Board fen={opts.fen.split(" ")[0] + " w - - 0 1"} size={500} />
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
