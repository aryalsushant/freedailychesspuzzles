import { META_THEMES, themeFromSlug, themeLabel, themeSlug } from "./themes";

export { themeLabel };

/** Tags that describe the puzzle's length, source or evaluation rather than a motif. */
const META = new Set(["advantage", "crushing", "equality", ...META_THEMES]);

/** Motifs worth showing, most specific first (mate-in-N before the generic "mate"). */
export function displayThemes(themes: string[]): string[] {
  const hasMateIn = themes.some((t) => /^mateIn\d$/.test(t));
  const shown = themes.filter((t) => !META.has(t) && !(t === "mate" && hasMateIn));
  const rank = (t: string) =>
    /^mateIn\d$/.test(t) ? 0 : t.endsWith("Mate") ? 1 : /(Endgame|^endgame|^middlegame|^opening)$/.test(t) ? 3 : 2;
  return shown.sort((a, b) => rank(a) - rank(b));
}

export interface ThemeHub {
  slug: string;
  /** Lichess theme key; null for hubs defined by difficulty. */
  key: string | null;
  /** Only puzzles from this daily slot (1-6). */
  slot?: number;
  name: string;
  group: "Checkmates" | "Tactics" | "Endgames" | "By level";
  /** One line for the index and meta descriptions. */
  summary: string;
}

export const THEME_HUBS: ThemeHub[] = [
  { slug: "mate-in-1", key: "mateIn1", name: "Mate in 1", group: "Checkmates", summary: "Find the single move that ends the game." },
  { slug: "mate-in-2", key: "mateIn2", name: "Mate in 2", group: "Checkmates", summary: "A forcing first move, then mate whatever the defence." },
  { slug: "mate-in-3", key: "mateIn3", name: "Mate in 3", group: "Checkmates", summary: "Three-move combinations built from checks and sacrifices." },
  { slug: "back-rank-mate", key: "backRankMate", name: "Back-rank mate", group: "Checkmates", summary: "Punish a king trapped behind its own pawns." },
  { slug: "smothered-mate", key: "smotheredMate", name: "Smothered mate", group: "Checkmates", summary: "A lone knight mates a king boxed in by its own pieces." },
  { slug: "fork", key: "fork", name: "Fork", group: "Tactics", summary: "One piece attacks two targets at once." },
  { slug: "pin", key: "pin", name: "Pin", group: "Tactics", summary: "Freeze a piece in front of something more valuable." },
  { slug: "skewer", key: "skewer", name: "Skewer", group: "Tactics", summary: "Attack a valuable piece and win what stands behind it." },
  { slug: "discovered-attack", key: "discoveredAttack", name: "Discovered attack", group: "Tactics", summary: "Move one piece to unleash another." },
  { slug: "double-check", key: "doubleCheck", name: "Double check", group: "Tactics", summary: "Two checks at once: the king must move." },
  { slug: "sacrifice", key: "sacrifice", name: "Sacrifice", group: "Tactics", summary: "Give up material for something worth more." },
  { slug: "deflection", key: "deflection", name: "Deflection", group: "Tactics", summary: "Drag a defender away from its duty." },
  { slug: "attraction", key: "attraction", name: "Attraction", group: "Tactics", summary: "Lure a piece, often the king, onto a fatal square." },
  { slug: "clearance", key: "clearance", name: "Clearance", group: "Tactics", summary: "Vacate a square or line with tempo." },
  { slug: "intermezzo", key: "intermezzo", name: "Intermezzo", group: "Tactics", summary: "The in-between move your opponent forgot." },
  { slug: "quiet-move", key: "quietMove", name: "Quiet move", group: "Tactics", summary: "No check, no capture, and still decisive." },
  { slug: "trapped-piece", key: "trappedPiece", name: "Trapped piece", group: "Tactics", summary: "Hunt down a piece with nowhere to go." },
  { slug: "promotion", key: "promotion", name: "Promotion", group: "Endgames", summary: "Push a pawn through to a new queen." },
  { slug: "zugzwang", key: "zugzwang", name: "Zugzwang", group: "Endgames", summary: "Every move makes the defender's position worse." },
  { slug: "endgame", key: "endgame", name: "Endgame", group: "Endgames", summary: "Few pieces, precise calculation." },
  { slug: "rook-endgame", key: "rookEndgame", name: "Rook endgame", group: "Endgames", summary: "The most common endgame in practical play." },
  { slug: "pawn-endgame", key: "pawnEndgame", name: "Pawn endgame", group: "Endgames", summary: "Kings and pawns, where every tempo counts." },
  { slug: "beginner", key: null, slot: 1, name: "Beginner puzzles", group: "By level", summary: "The first puzzle of each daily set, rated 950 or lower." },
];

const BY_KEY = new Map(THEME_HUBS.filter((h) => h.key).map((h) => [h.key as string, h]));

export function hubForTheme(key: string): ThemeHub | undefined {
  return BY_KEY.get(key);
}

export function hubBySlug(slug: string): ThemeHub | undefined {
  return THEME_HUBS.find((h) => h.slug === slug);
}

/** Theme key for a slug, if it is a known Lichess theme (any tag the player links to). */
export function themeForSlug(slug: string): string | undefined {
  const key = themeFromSlug(slug);
  return key && themeSlug(key) === slug ? key : undefined;
}
