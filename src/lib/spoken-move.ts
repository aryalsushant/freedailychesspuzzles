const PIECE: Record<string, string> = { K: "king", Q: "queen", R: "rook", B: "bishop", N: "knight" };

/**
 * A move in words for screen readers: "Nxf6+" → "knight takes f6, check".
 * Screen readers read raw notation letter by letter, which means nothing to a beginner.
 */
export function spokenSan(san: string): string {
  const mate = san.endsWith("#");
  const check = !mate && san.endsWith("+");
  const s = san.replace(/[+#!?]+$/, "");
  let words: string;
  if (s === "O-O") words = "castles kingside";
  else if (s === "O-O-O") words = "castles queenside";
  else {
    const m = /^([KQRBN])?([a-h]?[1-8]?)(x)?([a-h][1-8])(?:=([QRBN]))?$/.exec(s);
    if (!m) return san;
    const [, piece, from, takes, to, promo] = m;
    words = [
      // the file a pawn takes from, or the file/rank that tells two pieces apart ("exd5", "Nbd2")
      piece ? PIECE[piece] : from ? `${from} pawn` : "pawn",
      piece && from ? `from ${from}` : "",
      takes ? "takes" : "to",
      to,
      promo ? `and becomes a ${PIECE[promo]}` : "",
    ]
      .filter(Boolean)
      .join(" ");
  }
  return words + (mate ? ", checkmate" : check ? ", check" : "");
}
