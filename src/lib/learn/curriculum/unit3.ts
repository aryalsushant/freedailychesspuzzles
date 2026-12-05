import type { Unit } from "../types";
import { START_FEN, pos, reach, sq } from "./helpers";

const E4E5 = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2";
const A4E5 = "rnbqkbnr/pppp1ppp/8/4p3/P7/8/1PPPPPPP/RNBQKBNR w KQkq - 0 2";

const BISHOP_MID = pos({ d4: "B" });
const ROOK_MID = pos({ d4: "R" });
const QUEEN_WALLS = pos({ d4: "Q", d6: "P", f6: "P", b2: "P", f4: "P", b4: "P" });
const KING_MID = pos({ e4: "K" });
const KING_ROOK = pos({ d4: "K", e8: "r" });

export const unit3: Unit = {
  id: "long-range",
  title: "The long-range pieces",
  blurb: "Bishops, rooks, the queen and the king",
  color: "var(--lvl-3)",
  lessons: [
    {
      id: "bishop",
      title: "Bishops",
      blurb: "Diagonals, as far as you like",
      icon: "b",
      steps: [
        {
          kind: "info",
          text: "Bishops move diagonally, as many squares as they like. At the start the pawns box them in.",
          fen: START_FEN,
          highlights: sq("c1", "f1"),
        },
        {
          kind: "move",
          text: "Moving the king's pawn opened a path. Bring the marked bishop out.",
          fen: E4E5,
          highlights: sq("f1"),
          goal: { type: "to", squares: sq("e2", "d3", "c4", "b5", "a6"), piece: "b" },
          wrong: "Move the marked bishop along its open diagonal.",
          done: "One pawn move freed a whole diagonal.",
        },
        {
          kind: "tap",
          text: "Tap every square this bishop can reach.",
          fen: BISHOP_MID,
          answer: reach(BISHOP_MID, "d4"),
        },
        {
          kind: "info",
          text: "A bishop never leaves its colour. You have one bishop for the light squares and one for the dark squares.",
          fen: BISHOP_MID,
          highlights: reach(BISHOP_MID, "d4"),
        },
        {
          kind: "stars",
          text: "Collect the stars with your bishop.",
          fen: pos({ c1: "B" }),
          stars: sq("g5", "d8", "a5"),
        },
        {
          kind: "stars",
          text: "Take all three black pawns.",
          fen: pos({ f1: "B", h3: "p", e6: "p", b3: "p" }),
          capture: true,
        },
        {
          kind: "choice",
          text: "This bishop is on a dark square. Can it ever reach the star?",
          fen: pos({ c1: "B" }),
          highlights: sq("e2"),
          options: ["Yes, in two moves", "No, the star is on a light square"],
          answer: 1,
          explain: "A dark-square bishop stays on dark squares all game.",
        },
      ],
    },
    {
      id: "rook",
      title: "Rooks",
      blurb: "Straight lines: up, down, sideways",
      icon: "r",
      steps: [
        {
          kind: "info",
          text: "Rooks move in straight lines: up, down, left or right, as far as they like.",
          fen: ROOK_MID,
          arrows: [["d4", "d8"], ["d4", "h4"], ["d4", "d1"], ["d4", "a4"]],
        },
        {
          kind: "tap",
          text: "Tap every square this rook can reach.",
          fen: ROOK_MID,
          answer: reach(ROOK_MID, "d4"),
        },
        {
          kind: "stars",
          text: "Collect the stars with your rook.",
          fen: pos({ a1: "R" }),
          stars: sq("a5", "h5", "h1"),
        },
        {
          kind: "stars",
          text: "Your own pawns are in the way. A rook can't jump. Find a way round to the stars.",
          fen: pos({ a1: "R", a4: "P", c3: "P", e1: "P" }),
          stars: sq("d3", "d8"),
        },
        {
          kind: "stars",
          text: "Take all the black pieces.",
          fen: pos({ d1: "R", d6: "p", a6: "p", a3: "n" }),
          capture: true,
        },
        {
          kind: "info",
          text: "At the start, rooks sit in the corners behind a wall of pieces. They usually come out late, once the way is clear.",
          fen: START_FEN,
          highlights: sq("a1", "h1"),
        },
        {
          kind: "move",
          text: "The pawn in front moved, so this rook can go up. Lift it.",
          fen: A4E5,
          highlights: sq("a1"),
          goal: { type: "to", squares: sq("a2", "a3"), piece: "r" },
          wrong: "Move the marked rook up its open line.",
        },
      ],
    },
    {
      id: "queen",
      title: "The queen",
      blurb: "Rook and bishop in one",
      icon: "q",
      steps: [
        {
          kind: "info",
          text: "The queen moves like a rook and a bishop together: straight or diagonal, any distance. She's your strongest piece.",
          fen: pos({ d4: "Q" }),
          arrows: [["d4", "d8"], ["d4", "h8"], ["d4", "h4"], ["d4", "g1"], ["d4", "d1"], ["d4", "a1"], ["d4", "a4"], ["d4", "a7"]],
        },
        {
          kind: "tap",
          text: "Your own pawns block some lines. Tap every square the queen can still reach.",
          fen: QUEEN_WALLS,
          answer: reach(QUEEN_WALLS, "d4"),
        },
        {
          kind: "stars",
          text: "Collect the stars with your queen.",
          fen: pos({ d1: "Q" }),
          stars: sq("a4", "e8", "h5"),
        },
        {
          kind: "stars",
          text: "Take all the black pieces.",
          fen: pos({ d1: "Q", h5: "p", h8: "r", a8: "n", a2: "b" }),
          capture: true,
        },
        {
          kind: "move",
          text: "From the start, the queen gets out once a pawn moves. Move her one square out, to the marked square.",
          fen: E4E5,
          highlights: sq("e2"),
          goal: { type: "to", squares: sq("e2"), piece: "q" },
          wrong: "Move the queen to the marked square.",
        },
        {
          kind: "choice",
          text: "Should you rush the queen out early in a game?",
          fen: E4E5,
          options: ["Yes, she's the strongest", "Usually not"],
          answer: 1,
          explain: "Smaller pieces can chase her around and you lose time. Bring the knights and bishops out first.",
        },
      ],
    },
    {
      id: "king",
      title: "The king",
      blurb: "Slow, but everything depends on him",
      icon: "k",
      steps: [
        {
          kind: "info",
          text: "The king moves one square in any direction. He's slow, but the whole game is about him.",
          fen: KING_MID,
          highlights: reach(KING_MID, "e4"),
        },
        {
          kind: "tap",
          text: "Tap every square the king can go to.",
          fen: KING_MID,
          answer: reach(KING_MID, "e4"),
        },
        {
          kind: "stars",
          text: "Walk the king to the stars.",
          fen: pos({ e1: "K" }),
          stars: sq("d3", "e5"),
        },
        {
          kind: "info",
          text: "A king may never step onto a square an enemy piece attacks. This rook guards the whole marked line.",
          fen: KING_ROOK,
          highlights: sq("e1", "e2", "e3", "e4", "e5", "e6", "e7"),
        },
        {
          kind: "tap",
          text: "Tap every square the king can safely go to.",
          fen: KING_ROOK,
          answer: reach(KING_ROOK, "d4"),
          done: "The rook keeps the king off the whole line.",
        },
        {
          kind: "choice",
          text: "Can a king ever be taken?",
          fen: START_FEN,
          options: ["Yes, like any piece", "No, the game ends before that"],
          answer: 1,
          explain: "When a king is attacked and has no way out, that's checkmate and the game is over.",
        },
        {
          kind: "choice",
          text: "Early in the game, where is the king safest?",
          fen: START_FEN,
          options: ["Out in the middle, helping", "Tucked away behind his pawns"],
          answer: 1,
          explain: "Keep him back while lots of pieces are on the board. He comes out at the end, when it's safer.",
        },
      ],
    },
  ],
};
