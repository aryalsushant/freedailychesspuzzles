import type { Unit } from "../types";
import { START_FEN, pos, reach, sq } from "./helpers";

const E4E5 = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2";
const E4D5 = "rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2";
const PAWN_TAP = pos({ d4: "P", d5: "p", c5: "n", e5: "b" });
const KNIGHT_MID = pos({ d4: "N" });

export const unit2: Unit = {
  id: "first-movers",
  title: "The first movers",
  blurb: "Pawns and knights, the pieces that can move at the start",
  color: "var(--lvl-2)",
  lessons: [
    {
      id: "pawn",
      title: "Pawns",
      blurb: "Forward one, two at the start, take sideways",
      icon: "p",
      steps: [
        {
          kind: "info",
          text: "A pawn moves straight forward, one square at a time. On its very first move it may go two.",
          fen: START_FEN,
          arrows: [["e2", "e4"]],
          highlights: sq("e3", "e4"),
        },
        {
          kind: "move",
          text: "Push the marked pawn two squares.",
          fen: START_FEN,
          highlights: sq("e2"),
          goal: { type: "to", squares: sq("e4"), piece: "p" },
          wrong: "Two squares up, with the marked pawn.",
        },
        {
          kind: "info",
          text: "Black did the same. Now the two pawns block each other. A pawn can't move into a piece in front of it.",
          fen: E4E5,
          highlights: sq("e4", "e5"),
        },
        {
          kind: "move",
          text: "Your marked pawn is stuck. Move a different pawn instead.",
          fen: E4E5,
          highlights: sq("e4"),
          goal: { type: "to", squares: sq("a3", "a4", "b3", "b4", "c3", "c4", "d3", "d4", "f3", "f4", "g3", "g4", "h3", "h4"), piece: "p" },
          wrong: "Pick another pawn. The marked one can't move.",
        },
        {
          kind: "info",
          title: "Taking",
          text: "Pawns take differently from how they move: one square diagonally forward. The piece taken leaves the board.",
          fen: E4D5,
          arrows: [["e4", "d5"]],
        },
        {
          kind: "move",
          text: "Take the black pawn with your pawn.",
          fen: E4D5,
          goal: { type: "line", moves: ["e4d5"] },
          wrong: "Your pawn takes diagonally, onto the black pawn.",
          done: "Gone. Your pawn now stands where Black's was.",
        },
        {
          kind: "tap",
          text: "Tap every square this white pawn can move to.",
          fen: PAWN_TAP,
          answer: reach(PAWN_TAP, "d4"),
          done: "It can't go forward, the pawn blocks it. But it can take either piece on the diagonal.",
        },
        {
          kind: "stars",
          text: "Take all three black pawns with your one pawn.",
          fen: pos({ d2: "P", e3: "p", d4: "p", c5: "p" }),
          capture: true,
        },
        {
          kind: "choice",
          text: "Can a pawn move backward?",
          fen: pos({ e4: "P" }),
          options: ["Yes, one square", "Never"],
          answer: 1,
          explain: "Pawns only ever go forward. That's why each pawn move matters.",
        },
        {
          kind: "info",
          text: "A pawn that reaches the far side of the board turns into a queen, or a rook, bishop or knight. You'll learn more about that later.",
          fen: pos({ e7: "P" }),
          arrows: [["e7", "e8"]],
        },
        {
          kind: "play",
          title: "Pawn race",
          text: "Pawn race! Only pawns. Get one to the far side first and you win. Take Black's pawns when you can.",
          fen: "8/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1",
          goal: "promote",
          bot: "random",
          done: "You made it across first.",
        },
      ],
    },
    {
      id: "knight",
      title: "Knights",
      blurb: "The L-shaped jump",
      icon: "n",
      steps: [
        {
          kind: "info",
          text: "The knight moves in an L: two squares one way, then one to the side. It's the only piece that jumps over others.",
          fen: START_FEN,
          arrows: [["g1", "f3"], ["g1", "h3"]],
        },
        {
          kind: "move",
          text: "Jump the right-hand knight to the marked square.",
          fen: START_FEN,
          highlights: sq("f3"),
          goal: { type: "to", squares: sq("f3"), piece: "n" },
          wrong: "The knight next to the right corner, onto the marked square.",
          done: "It jumped straight over the pawns.",
        },
        {
          kind: "tap",
          text: "In the middle of the board a knight has 8 squares. Tap them all.",
          fen: KNIGHT_MID,
          answer: reach(KNIGHT_MID, "d4"),
        },
        {
          kind: "stars",
          text: "Collect every star with your knight.",
          fen: pos({ b1: "N" }),
          stars: sq("c3", "e4", "f6"),
        },
        {
          kind: "info",
          text: "Notice something? Every jump lands on the other colour. Light to dark, dark to light.",
          fen: KNIGHT_MID,
          highlights: reach(KNIGHT_MID, "d4"),
        },
        {
          kind: "stars",
          text: "Collect the stars. The black pawns can't stop a knight, it jumps right over them.",
          fen: pos({ g1: "N", f2: "p", g2: "p", h2: "p", e2: "p" }),
          stars: sq("f3", "g5", "e6"),
        },
        {
          kind: "stars",
          text: "Knights take where they land. Take all three black pawns.",
          fen: pos({ d4: "N", e6: "p", c5: "p", b3: "p" }),
          capture: true,
        },
        {
          kind: "move",
          text: "Back to a real game. Bring a knight out toward the middle.",
          fen: E4E5,
          goal: { type: "to", squares: sq("c3", "f3"), piece: "n" },
          wrong: "Knights work best near the middle. Try one of the squares in front of the bishop's pawns.",
          done: "Knights and pawns are usually the first pieces to move.",
        },
        {
          kind: "play",
          title: "Knights and pawns",
          text: "Knights and pawns only. Get a pawn to the far side, or take all of Black's pieces, to win.",
          fen: "1n4n1/pppppppp/8/8/8/8/PPPPPPPP/1N4N1 w - - 0 1",
          goal: "promote",
          bot: "random",
          done: "You won with the two first movers.",
        },
      ],
    },
  ],
};
