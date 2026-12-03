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
  { slug: "mate-in-1", key: "mateIn1", name: "Mate in 1", group: "Checkmates", summary: "One move, and it's checkmate." },
  { slug: "mate-in-2", key: "mateIn2", name: "Mate in 2", group: "Checkmates", summary: "Your second move mates, whatever they reply." },
  { slug: "mate-in-3", key: "mateIn3", name: "Mate in 3", group: "Checkmates", summary: "Three moves to mate, usually with checks and a sacrifice." },
  { slug: "back-rank-mate", key: "backRankMate", name: "Back-rank mate", group: "Checkmates", summary: "Mate on the first or eighth rank, behind the king's own pawns." },
  { slug: "smothered-mate", key: "smotheredMate", name: "Smothered mate", group: "Checkmates", summary: "A knight mates a king surrounded by its own pieces." },
  { slug: "fork", key: "fork", name: "Fork", group: "Tactics", summary: "One move attacks two pieces." },
  { slug: "pin", key: "pin", name: "Pin", group: "Tactics", summary: "A piece stuck in front of something worth more." },
  { slug: "skewer", key: "skewer", name: "Skewer", group: "Tactics", summary: "Attack a big piece and take the one behind it." },
  { slug: "discovered-attack", key: "discoveredAttack", name: "Discovered attack", group: "Tactics", summary: "Move one piece to open an attack from another." },
  { slug: "double-check", key: "doubleCheck", name: "Double check", group: "Tactics", summary: "Check from two pieces, so the king has to move." },
  { slug: "sacrifice", key: "sacrifice", name: "Sacrifice", group: "Tactics", summary: "Give up material to get more back." },
  { slug: "deflection", key: "deflection", name: "Deflection", group: "Tactics", summary: "Force a defender off the square it guards." },
  { slug: "attraction", key: "attraction", name: "Attraction", group: "Tactics", summary: "Force a piece, often the king, onto a bad square." },
  { slug: "clearance", key: "clearance", name: "Clearance", group: "Tactics", summary: "Move your own piece out of the way, with tempo." },
  { slug: "intermezzo", key: "intermezzo", name: "Intermezzo", group: "Tactics", summary: "A check or threat before the expected recapture." },
  { slug: "quiet-move", key: "quietMove", name: "Quiet move", group: "Tactics", summary: "A move with no check or capture that still wins." },
  { slug: "trapped-piece", key: "trappedPiece", name: "Trapped piece", group: "Tactics", summary: "Win a piece that has no safe squares." },
  { slug: "promotion", key: "promotion", name: "Promotion", group: "Endgames", summary: "Get a pawn to the last rank." },
  { slug: "zugzwang", key: "zugzwang", name: "Zugzwang", group: "Endgames", summary: "The side to move would rather pass." },
  { slug: "endgame", key: "endgame", name: "Endgame", group: "Endgames", summary: "Kings, pawns and a few pieces." },
  { slug: "rook-endgame", key: "rookEndgame", name: "Rook endgame", group: "Endgames", summary: "Rooks and pawns, the most common ending." },
  { slug: "pawn-endgame", key: "pawnEndgame", name: "Pawn endgame", group: "Endgames", summary: "Only kings and pawns." },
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
