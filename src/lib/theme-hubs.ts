/** Human-readable names for Lichess puzzle theme keys. */
export const THEME_LABELS: Record<string, string> = {
  advancedPawn: "Advanced pawn",
  advantage: "Advantage",
  anastasiaMate: "Anastasia's mate",
  arabianMate: "Arabian mate",
  attackingF2F7: "Attacking f2/f7",
  attraction: "Attraction",
  backRankMate: "Back-rank mate",
  balestraMate: "Balestra mate",
  bishopEndgame: "Bishop endgame",
  blindSwineMate: "Blind swine mate",
  bodenMate: "Boden's mate",
  capturingDefender: "Capture the defender",
  castling: "Castling",
  clearance: "Clearance",
  cornerMate: "Corner mate",
  crushing: "Crushing",
  defensiveMove: "Defensive move",
  deflection: "Deflection",
  discoveredAttack: "Discovered attack",
  discoveredCheck: "Discovered check",
  doubleBishopMate: "Double bishop mate",
  doubleCheck: "Double check",
  dovetailMate: "Dovetail mate",
  enPassant: "En passant",
  endgame: "Endgame",
  epauletteMate: "Epaulette mate",
  equality: "Equality",
  exposedKing: "Exposed king",
  fork: "Fork",
  hangingPiece: "Hanging piece",
  hookMate: "Hook mate",
  interference: "Interference",
  intermezzo: "Intermezzo",
  killBoxMate: "Kill box mate",
  kingsideAttack: "Kingside attack",
  knightEndgame: "Knight endgame",
  long: "Long",
  master: "Master game",
  masterVsMaster: "Master vs master",
  mate: "Checkmate",
  mateIn1: "Mate in 1",
  mateIn2: "Mate in 2",
  mateIn3: "Mate in 3",
  mateIn4: "Mate in 4",
  mateIn5: "Mate in 5+",
  middlegame: "Middlegame",
  morphysMate: "Morphy's mate",
  oneMove: "One move",
  opening: "Opening",
  operaMate: "Opera mate",
  pawnEndgame: "Pawn endgame",
  pillsburysMate: "Pillsbury's mate",
  pin: "Pin",
  promotion: "Promotion",
  queenEndgame: "Queen endgame",
  queenRookEndgame: "Queen and rook endgame",
  queensideAttack: "Queenside attack",
  quietMove: "Quiet move",
  rookEndgame: "Rook endgame",
  sacrifice: "Sacrifice",
  short: "Short",
  skewer: "Skewer",
  smotheredMate: "Smothered mate",
  superGM: "Super GM game",
  swallowstailMate: "Swallow's tail mate",
  trappedPiece: "Trapped piece",
  triangleMate: "Triangle mate",
  underPromotion: "Underpromotion",
  veryLong: "Very long",
  vukovicMate: "Vukovic mate",
  xRayAttack: "X-ray attack",
  zugzwang: "Zugzwang",
};

/** Tags that describe the puzzle's length, source or evaluation rather than a motif. */
const META = new Set([
  "advantage", "crushing", "equality", "short", "long", "veryLong", "oneMove",
  "master", "masterVsMaster", "superGM",
]);

export function themeLabel(key: string): string {
  return THEME_LABELS[key] ?? key.replace(/([a-z])([A-Z0-9])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
}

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

/** URL slug for a theme key: mateIn2 -> "mate-in-2", xRayAttack -> "x-ray-attack". */
export function slugForTheme(key: string): string {
  return key
    .replace(/([a-z])([A-Z0-9])/g, "$1-$2")
    .replace(/([0-9])([A-Za-z])/g, "$1-$2")
    .toLowerCase();
}

/** Motif theme key for a slug, if it is a known, non-meta Lichess theme. */
export function themeForSlug(slug: string): string | undefined {
  return Object.keys(THEME_LABELS).find((k) => !META.has(k) && slugForTheme(k) === slug);
}
