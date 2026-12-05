import type { Unit } from "../types";
import { pos, sq } from "./helpers";

const ITALIAN = "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4";
const QUEENSIDE = "r3kbnr/ppp1pppp/2nq4/3p1b2/3P1B2/2NQ4/PPP1PPPP/R3KBNR w KQkq - 6 5";
const BLOCKED_SHORT = pos(
  { e1: "K", a1: "R", h1: "R", a2: "P", b2: "P", c2: "P", f2: "P", g2: "P", h2: "P", c4: "b", e8: "k" },
  "w",
  "KQ",
);

export const unit6: Unit = {
  id: "special",
  title: "Special moves",
  blurb: "Castling, promotion, en passant",
  color: "var(--lvl-6)",
  ink: "#ffffff",
  lessons: [
    {
      id: "castling",
      title: "Castling",
      blurb: "King to safety, rook to work",
      icon: "castle",
      steps: [
        {
          kind: "info",
          title: "Castling",
          text: "Once a game, your king and a rook can move together. The king steps two squares toward the rook, and the rook jumps over to the other side of him.",
          fen: ITALIAN,
          arrows: [["e1", "g1"], ["h1", "f1"]],
        },
        {
          kind: "move",
          text: "The pieces between your king and the right-hand rook have moved out. Castle: move the king two squares to the right.",
          fen: ITALIAN,
          highlights: sq("e1", "g1"),
          goal: { type: "castle", side: "k" },
          wrong: "Pick up the king and put him two squares to the right. The rook follows by itself.",
          done: "King tucked in the corner, rook in the middle. That's why you castle.",
        },
        {
          kind: "move",
          text: "You can castle to the left too, once three squares are clear. Move the king two squares left.",
          fen: QUEENSIDE,
          highlights: sq("e1", "c1"),
          goal: { type: "castle", side: "q" },
          wrong: "Two squares to the left with the king.",
        },
        {
          kind: "info",
          title: "When you can't castle",
          text: "You can't castle if the king or that rook has already moved, if you're in check, or if the king would pass over or land on an attacked square.",
          fen: BLOCKED_SHORT,
          arrows: [["c4", "f1"]],
        },
        {
          kind: "move",
          text: "The black bishop watches one square the king would cross on the right. Castle on the side you're allowed to.",
          fen: BLOCKED_SHORT,
          goal: { type: "castle", side: "q" },
          wrong: "On the right, the king would pass a square the bishop attacks. Castle left.",
        },
        {
          kind: "choice",
          text: "Your king stepped forward and back again. Can he still castle?",
          fen: ITALIAN,
          options: ["Yes, he's back home", "No, he has moved"],
          answer: 1,
          explain: "Once the king moves, castling is gone for the rest of the game.",
        },
      ],
    },
    {
      id: "promotion",
      title: "Promotion",
      blurb: "A pawn becomes a queen",
      icon: "q",
      steps: [
        {
          kind: "info",
          text: "When a pawn reaches the far side, it turns into a queen, rook, bishop or knight. Your choice. You can have two queens this way.",
          fen: pos({ e7: "P", a1: "K", h3: "k" }),
          arrows: [["e7", "e8"]],
        },
        {
          kind: "move",
          text: "Push the pawn to the end and pick a queen.",
          fen: pos({ e7: "P", a1: "K", h3: "k" }),
          goal: { type: "to", squares: sq("e8"), piece: "p" },
        },
        {
          kind: "move",
          text: "Pawns can also promote by taking. Take the rook and promote.",
          fen: pos({ d7: "P", c8: "r", a1: "K", h6: "k" }),
          goal: { type: "line", moves: ["d7c8"] },
          wrong: "Pawns take diagonally, even on the last step.",
        },
        {
          kind: "move",
          text: "Promote and give checkmate in the same move.",
          fen: pos({ h8: "k", g7: "p", h7: "p", e7: "P", a1: "K" }),
          goal: { type: "mate" },
          wrong: "A new queen on the top row would check the king. Is there any way out?",
        },
        {
          kind: "choice",
          text: "Which piece do players pick almost every time?",
          fen: pos({ e7: "P", a1: "K", h3: "k" }),
          options: ["Queen", "Rook", "Knight"],
          answer: 0,
          explain: "The queen is the strongest. Very rarely a knight is better, but that's for later.",
        },
        {
          kind: "play",
          text: "Get your pawn to the end before the black king catches it.",
          fen: pos({ a5: "P", e2: "K", h6: "k" }),
          goal: "promote",
          bot: "defend",
          done: "A new queen. With a queen you can force checkmate.",
        },
      ],
    },
    {
      id: "en-passant",
      title: "En passant",
      blurb: "The pawn capture in passing",
      icon: "p",
      steps: [
        {
          kind: "info",
          title: "En passant",
          text: "A pawn that jumps two squares can't sneak past yours. If it lands right beside your pawn, you may take it as if it had moved one square. This is called en passant, French for 'in passing'.",
          fen: pos({ e5: "P", d5: "p", e1: "K", e8: "k" }, "w", "-", "d6"),
          arrows: [["d7", "d5"], ["e5", "d6"]],
        },
        {
          kind: "move",
          text: "Black's pawn just jumped two squares and landed beside yours. Take it en passant.",
          fen: pos({ e5: "P", d5: "p", e1: "K", e8: "k" }, "w", "-", "d6"),
          goal: { type: "line", moves: ["e5d6"] },
          wrong: "Move your pawn diagonally behind the black pawn.",
          done: "Your pawn moved diagonally behind it, and the black pawn left the board.",
        },
        {
          kind: "move",
          text: "Again, on the other side of the board.",
          fen: pos({ b5: "P", c5: "p", g1: "K", g8: "k" }, "w", "-", "c6"),
          goal: { type: "line", moves: ["b5c6"] },
        },
        {
          kind: "choice",
          text: "The black pawn jumped two squares a few moves ago. Can you still take it en passant?",
          fen: pos({ e5: "P", d5: "p", e1: "K", e8: "k" }),
          options: ["Yes", "No, only right away"],
          answer: 1,
          explain: "En passant is only allowed on the very next move. After that, the chance is gone.",
        },
      ],
    },
  ],
};
