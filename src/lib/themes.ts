/** Lichess theme keys -> readable labels and URL slugs (mateIn2 -> "mate-in-2"). */
const LABELS: Record<string, string> = {
  mateIn1: "Mate in 1",
  mateIn2: "Mate in 2",
  mateIn3: "Mate in 3",
  mateIn4: "Mate in 4",
  mateIn5: "Mate in 5+",
  mate: "Checkmate",
  backRankMate: "Back-rank mate",
  smotheredMate: "Smothered mate",
  hookMate: "Hook mate",
  anastasiaMate: "Anastasia's mate",
  arabianMate: "Arabian mate",
  bodenMate: "Boden's mate",
  doubleBishopMate: "Double bishop mate",
  dovetailMate: "Dovetail mate",
  operaMate: "Opera mate",
  pillsburysMate: "Pillsbury's mate",
  morphysMate: "Morphy's mate",
  vukovicMate: "Vuković mate",
  killBoxMate: "Kill box mate",
  triangleMate: "Triangle mate",
  balestraMate: "Balestra mate",
  blindSwineMate: "Blind swine mate",
  cornerMate: "Corner mate",
  epauletteMate: "Epaulette mate",
  fork: "Fork",
  pin: "Pin",
  skewer: "Skewer",
  discoveredAttack: "Discovered attack",
  discoveredCheck: "Discovered check",
  doubleCheck: "Double check",
  sacrifice: "Sacrifice",
  deflection: "Deflection",
  attraction: "Attraction",
  interference: "Interference",
  clearance: "Clearance",
  xRayAttack: "X-ray attack",
  zugzwang: "Zugzwang",
  trappedPiece: "Trapped piece",
  hangingPiece: "Hanging piece",
  promotion: "Promotion",
  underPromotion: "Underpromotion",
  advancedPawn: "Advanced pawn",
  quietMove: "Quiet move",
  defensiveMove: "Defensive move",
  capturingDefender: "Capture the defender",
  intermezzo: "Intermezzo",
  exposedKing: "Exposed king",
  kingsideAttack: "Kingside attack",
  queensideAttack: "Queenside attack",
  attackingF2F7: "Attack on f2/f7",
  enPassant: "En passant",
  castling: "Castling",
  equality: "Equality",
  advantage: "Advantage",
  crushing: "Crushing",
  opening: "Opening",
  middlegame: "Middlegame",
  endgame: "Endgame",
  pawnEndgame: "Pawn endgame",
  rookEndgame: "Rook endgame",
  queenEndgame: "Queen endgame",
  bishopEndgame: "Bishop endgame",
  knightEndgame: "Knight endgame",
  queenRookEndgame: "Queen and rook endgame",
  short: "Short",
  long: "Long",
  veryLong: "Very long",
  oneMove: "One move",
  master: "Master game",
  masterVsMaster: "Master vs master",
  superGM: "Super GM game",
};

export function themeLabel(key: string): string {
  return LABELS[key] ?? key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
}

const SLUG_OVERRIDES: Record<string, string> = { attackingF2F7: "attacking-f2-f7" };

export function themeSlug(key: string): string {
  if (SLUG_OVERRIDES[key]) return SLUG_OVERRIDES[key];
  return key
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replace(/([a-zA-Z])(\d)/g, "$1-$2")
    .toLowerCase();
}

export function themeFromSlug(slug: string): string | null {
  const override = Object.entries(SLUG_OVERRIDES).find(([, v]) => v === slug);
  if (override) return override[0];
  const key = slug.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
  return key in LABELS ? key : null;
}

/** Themes that describe length or source rather than the idea of the puzzle. */
export const META_THEMES = new Set(["short", "long", "veryLong", "oneMove", "master", "masterVsMaster", "superGM"]);
