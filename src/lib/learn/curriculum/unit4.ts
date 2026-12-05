import type { Square } from "chess.js";
import type { PlaceStep, Step, Unit } from "../types";
import { START_FEN, pos, rank, sq } from "./helpers";
import { put } from "../rules";

/** Setting up the board, one piece type at a time. Each step's board includes the ones before. */
function setupSteps(): Step[] {
  const order: { piece: string; squares: Square[]; text: string }[] = [
    { piece: "R", squares: sq("a1", "h1"), text: "Rooks go in the corners. Tap both squares for the white rooks." },
    { piece: "N", squares: sq("b1", "g1"), text: "Knights go next to the rooks." },
    { piece: "B", squares: sq("c1", "f1"), text: "Bishops go next to the knights." },
    { piece: "Q", squares: sq("d1"), text: "The queen goes on her own colour. Tap the white queen's square." },
    { piece: "K", squares: sq("e1"), text: "The king takes the last square on the row." },
    { piece: "P", squares: rank(2), text: "Pawns fill the whole row in front. Tap all 8 squares." },
    { piece: "r", squares: sq("a8", "h8"), text: "Black mirrors White. Black's rooks go in the top corners." },
    { piece: "n", squares: sq("b8", "g8"), text: "Black's knights." },
    { piece: "b", squares: sq("c8", "f8"), text: "Black's bishops." },
    { piece: "q", squares: sq("d8"), text: "Black's queen, on her own colour: a dark square." },
    { piece: "k", squares: sq("e8"), text: "Black's king, right across from White's king." },
    { piece: "p", squares: rank(7), text: "And Black's 8 pawns." },
  ];
  let fen = "8/8/8/8/8/8/8/8 w - - 0 1";
  const steps: PlaceStep[] = [];
  for (const o of order) {
    steps.push({ kind: "place", fen, text: o.text, piece: o.piece, squares: o.squares });
    for (const s of o.squares) fen = put(fen, o.piece, s);
  }
  return steps;
}

const KNIGHT_TAKES = pos({ e4: "N", d6: "r", f6: "p", g3: "b", c8: "q", h8: "k", a1: "K" });
const HANGING = pos({ c3: "N", e4: "B", d5: "n", g6: "r", f7: "p", b6: "p", g8: "k", h1: "K" }, "w");
const ATTACKED_KNIGHT = pos({ d4: "N", c5: "p", g8: "k", g1: "K", f2: "P", g2: "P", h2: "P", a8: "r", b7: "b" });

export const unit4: Unit = {
  id: "capture",
  title: "Captures",
  blurb: "Set up a board, take pieces, keep yours",
  color: "var(--lvl-4)",
  lessons: [
    {
      id: "setup",
      title: "Set up the board",
      blurb: "Every piece in its place",
      icon: "board",
      steps: [
        {
          kind: "info",
          text: "Time to set up a game yourself. First, turn the board so a light square is in the bottom-right corner.",
          fen: "8/8/8/8/8/8/8/8 w - - 0 1",
          highlights: sq("h1"),
        },
        ...setupSteps(),
        {
          kind: "info",
          title: "Ready to play",
          text: "That's the starting position. Every game begins from here, and White moves first.",
          fen: START_FEN,
        },
        {
          kind: "choice",
          text: "Where does the white queen start?",
          fen: "rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1",
          options: ["On a light square", "On a dark square"],
          answer: 0,
          explain: "Queen on her own colour: white on light, black on dark.",
        },
      ],
    },
    {
      id: "captures",
      title: "Capturing",
      blurb: "Land on a piece to take it",
      icon: "swords",
      steps: [
        {
          kind: "info",
          text: "To take a piece, move onto its square. It leaves the board. Every piece takes the way it moves. Only the pawn is different.",
          fen: KNIGHT_TAKES,
          arrows: [["e4", "d6"]],
        },
        {
          kind: "move",
          text: "Your knight can take three different pieces. Take the rook.",
          fen: KNIGHT_TAKES,
          goal: { type: "line", moves: ["e4d6"] },
          wrong: "The rook is the tower-shaped piece.",
        },
        {
          kind: "stars",
          text: "Take every black piece. Use both your pieces.",
          fen: pos({ a1: "R", c1: "B", a6: "p", e3: "n", f4: "b", h6: "p" }),
          capture: true,
          par: 8,
        },
        {
          kind: "move",
          text: "Take the black queen. Which of your pieces can reach her?",
          fen: pos({ b1: "R", e2: "B", c3: "N", h5: "q", a8: "k", g1: "K" }),
          goal: { type: "line", moves: ["e2h5"] },
          wrong: "Look for a piece with a line, or an L, to the queen.",
        },
        {
          kind: "stars",
          text: "Pawns take diagonally. Clear the board with these two pawns.",
          fen: pos({ c2: "P", f2: "P", d3: "p", e4: "p", g3: "p", h4: "p" }),
          capture: true,
        },
      ],
    },
    {
      id: "values",
      title: "What pieces are worth",
      blurb: "Trade up, never down",
      icon: "star",
      steps: [
        {
          kind: "info",
          title: "Points",
          text: "Players count pieces in points. Pawn 1. Knight 3. Bishop 3. Rook 5. Queen 9. The king can't be traded, so he has no number.",
          fen: START_FEN,
        },
        {
          kind: "choice",
          text: "Which is worth more?",
          fen: pos({ d4: "R", e5: "n" }),
          options: ["The rook", "The knight"],
          answer: 0,
          explain: "Rook 5, knight 3.",
        },
        {
          kind: "choice",
          text: "You give up your knight to take a queen. Good deal?",
          fen: pos({ e5: "N", d7: "q" }),
          options: ["Yes, 3 for 9", "No"],
          answer: 0,
          explain: "You gave 3 points and got 9. That's a great trade.",
        },
        {
          kind: "choice",
          text: "Your queen takes a pawn, then a pawn takes your queen. How did that go?",
          fen: pos({ d4: "Q", e5: "p", f6: "p" }),
          arrows: [["d4", "e5"], ["f6", "e5"]],
          options: ["You won a pawn", "You lost 8 points"],
          answer: 1,
          explain: "You got 1 and lost 9. Before you take, check whether the piece is guarded.",
        },
        {
          kind: "move",
          text: "Your bishop can take a pawn or a rook. Take the one worth more.",
          fen: pos({ d3: "B", a6: "r", h7: "p", e8: "k", e1: "K" }),
          goal: { type: "line", moves: ["d3a6"] },
          wrong: "A rook is worth 5, a pawn 1.",
        },
        {
          kind: "move",
          text: "Your knight can take two pieces. Pick the bigger prize.",
          fen: pos({ e5: "N", d7: "b", f7: "q", h8: "k", a1: "K" }),
          goal: { type: "line", moves: ["e5f7"] },
          wrong: "Queen 9, bishop 3.",
        },
        {
          kind: "choice",
          text: "Count it up. White has a queen and a pawn. Black has two rooks. Who is ahead?",
          fen: pos({ d1: "Q", e4: "P", a8: "r", h8: "r", g1: "K", g8: "k" }),
          options: ["White", "Black", "Even"],
          answer: 2,
          explain: "Queen 9 + pawn 1 = 10. Rook 5 + rook 5 = 10.",
        },
      ],
    },
    {
      id: "safety",
      title: "Keep pieces safe",
      blurb: "Guarded or hanging?",
      icon: "k",
      steps: [
        {
          kind: "info",
          text: "A piece is guarded when one of your pieces could take back if it's captured. A piece nobody guards is hanging: free to take.",
          fen: HANGING,
          highlights: sq("d5"),
        },
        {
          kind: "tap",
          text: "One black piece can be taken for free. Tap it.",
          fen: HANGING,
          answer: sq("d5"),
          done: "Nothing guards the knight. You can take it for free.",
        },
        {
          kind: "move",
          text: "Take the free piece.",
          fen: HANGING,
          goal: { type: "to", squares: sq("d5") },
          wrong: "Nothing guards the black knight in the middle. Take that one.",
        },
        {
          kind: "move",
          text: "A pawn attacks your knight. Move the knight to a square where nothing can take it.",
          fen: ATTACKED_KNIGHT,
          highlights: sq("d4"),
          goal: { type: "to", squares: sq("b3", "b5", "c2", "e2", "e6", "f5"), piece: "n" },
          wrong: "That square is covered. Watch the pawn and the black bishop.",
        },
        {
          kind: "choice",
          text: "Before every move, what should you ask?",
          fen: START_FEN,
          options: ["Can anything take the piece I'm moving?", "Which piece looks nicest?"],
          answer: 0,
          explain: "Most beginner games are lost by leaving pieces hanging. One quick look saves them.",
        },
      ],
    },
  ],
};
