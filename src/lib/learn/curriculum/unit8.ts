import type { Unit } from "../types";
import { START_FEN, pos, sq } from "./helpers";

const E4E5 = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2";
const E4E5_NF3_NC6 = "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3";
const ITALIAN = "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4";
const SCHOLAR_THREAT = "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3";
const BACK_RANK_THREAT = pos({ g1: "K", f2: "P", g2: "P", h2: "P", a2: "P", e5: "N", b8: "r", g8: "k", f7: "p", g7: "p", h7: "p" });
const EMPTY = "8/8/8/8/8/8/8/8 w - - 0 1";

export const unit8: Unit = {
  id: "first-game",
  title: "Your first game",
  blurb: "How to start well, then play a whole game",
  color: "var(--good)",
  lessons: [
    {
      id: "opening",
      title: "Starting well",
      blurb: "Centre, pieces out, castle",
      icon: "book",
      steps: [
        {
          kind: "info",
          title: "Three rules",
          text: "1. Put a pawn in the middle. 2. Bring out your knights and bishops. 3. Castle. Do these in your first moves and you'll be fine.",
          fen: ITALIAN,
        },
        {
          kind: "move",
          text: "Rule 1: put a middle pawn two squares forward.",
          fen: START_FEN,
          highlights: sq("d2", "e2"),
          goal: { type: "to", squares: sq("d4", "e4"), piece: "p" },
          wrong: "One of the two pawns in front of the king and queen.",
        },
        {
          kind: "move",
          text: "Rule 2: bring a knight out toward the middle.",
          fen: E4E5,
          goal: { type: "to", squares: sq("c3", "f3"), piece: "n" },
          wrong: "Knights belong toward the middle, not on the edge.",
        },
        {
          kind: "move",
          text: "Rule 2 again: now a bishop.",
          fen: E4E5_NF3_NC6,
          goal: { type: "to", squares: sq("c4", "b5", "d3", "e2"), piece: "b" },
          wrong: "Move the bishop whose path the pawn opened.",
        },
        {
          kind: "move",
          text: "Rule 3: castle your king to safety.",
          fen: ITALIAN,
          goal: { type: "castle" },
          wrong: "King two squares toward the rook.",
        },
        {
          kind: "choice",
          text: "Which of these breaks the rules?",
          fen: E4E5,
          options: ["Moving a knight out", "Taking the queen out on move 2", "Castling early"],
          answer: 1,
          explain: "An early queen gets chased by smaller pieces, and you fall behind.",
        },
        {
          kind: "choice",
          text: "Should you move the same piece again and again at the start?",
          fen: START_FEN,
          options: ["Yes, keep it busy", "No, get every piece out once"],
          answer: 1,
          explain: "Each move should bring a new piece into the game.",
        },
        {
          kind: "play",
          text: "Play the first 6 moves of a game with the three rules. Black answers each one.",
          fen: START_FEN,
          goal: "develop",
          moves: 6,
          bot: "random",
          done: "A good start: middle, pieces out, king safe.",
        },
      ],
    },
    {
      id: "traps",
      title: "Early traps",
      blurb: "Don't get mated in four moves",
      icon: "mate",
      steps: [
        {
          kind: "info",
          text: "You're Black. White's queen and bishop both aim at the pawn next to your king. If you ignore it, the queen takes that pawn and it's checkmate.",
          fen: SCHOLAR_THREAT,
          flip: true,
          arrows: [["h5", "f7"], ["c4", "f7"]],
        },
        {
          kind: "move",
          text: "Stop the mate. Guard the pawn or block the queen.",
          fen: SCHOLAR_THREAT,
          flip: true,
          goal: { type: "nomate" },
          wrong: "That leaves the pawn next to your king with no defender. The queen takes it, and it's mate.",
          done: "Safe. And White's queen is out early, so you can chase her with your pieces.",
        },
        {
          kind: "info",
          text: "Another trap: the back row. Your pawns keep your king safe, but they also box him in. A rook or queen on that row is mate.",
          fen: BACK_RANK_THREAT,
          arrows: [["b8", "b1"]],
        },
        {
          kind: "move",
          text: "Black's rook threatens mate on your back row. Stop it.",
          fen: BACK_RANK_THREAT,
          goal: { type: "nomate" },
          wrong: "After that the rook drops to your back row and it's mate. Give your king a square to run to.",
          done: "Your king has room now. Many players make this little pawn move early for just this reason.",
        },
        {
          kind: "choice",
          text: "After your opponent moves, what should you check first?",
          fen: START_FEN,
          options: ["What their move attacks", "Whether I like my position"],
          answer: 0,
          explain: "Ask what the move threatens. Most traps work only on players who don't.",
        },
      ],
    },
    {
      id: "notation",
      title: "Reading moves",
      blurb: "e4, Nf3, O-O",
      icon: "book",
      steps: [
        {
          kind: "info",
          text: "Every square has a name. Columns are letters a to h, left to right. Rows are numbers 1 to 8, from White's side. The marked square is e4.",
          fen: EMPTY,
          highlights: sq("e4"),
        },
        { kind: "tap", text: "Tap e4.", fen: EMPTY, answer: sq("e4") },
        { kind: "tap", text: "Tap g7.", fen: EMPTY, answer: sq("g7") },
        { kind: "tap", text: "Tap a1 and h8.", fen: EMPTY, answer: sq("a1", "h8") },
        {
          kind: "info",
          title: "Moves",
          text: "A move is the piece's letter and the square it goes to: K king, Q queen, R rook, B bishop, N knight. Pawns have no letter. So Nf3 means knight to f3, and e4 means a pawn to e4.",
          fen: START_FEN,
        },
        {
          kind: "move",
          text: "Play e4.",
          fen: START_FEN,
          goal: { type: "line", moves: ["e2e4"] },
          wrong: "e4 is a pawn move: the pawn in front of the king, two squares.",
        },
        {
          kind: "move",
          text: "Black played e5. Now play Nf3.",
          fen: E4E5,
          goal: { type: "line", moves: ["g1f3"] },
          wrong: "N is the knight. Find f3 along the bottom and left edges.",
        },
        {
          kind: "info",
          title: "Symbols",
          text: "x means takes: Bxf7 is bishop takes on f7. + is check, # is checkmate. O-O is castling short (toward the near rook), O-O-O is castling long.",
          fen: ITALIAN,
        },
        {
          kind: "choice",
          text: "What does Qxe5+ mean?",
          fen: START_FEN,
          options: ["Queen moves to e5", "Queen takes on e5, with check", "Queen takes on e5 and it's mate"],
          answer: 1,
        },
        {
          kind: "choice",
          text: "What is O-O?",
          fen: ITALIAN,
          options: ["Castling short", "A draw offer", "A pawn move"],
          answer: 0,
        },
      ],
    },
    {
      id: "first-game",
      title: "Your first game",
      blurb: "A whole game against the computer",
      icon: "flag",
      steps: [
        {
          kind: "info",
          title: "The final level",
          text: "A full game from the starting position, against the computer. Middle pawn, pieces out, castle. Check what every move attacks. Then hunt the king.",
          fen: START_FEN,
        },
        {
          kind: "play",
          text: "Play a full game. Checkmate wins it. A draw counts too.",
          fen: START_FEN,
          goal: "game",
          bot: "easy",
          done: "You played a whole game of chess. You're not a noob any more.",
        },
      ],
    },
  ],
};
