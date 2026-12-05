import type { Metadata } from "next";
import Link from "next/link";
import type { Square } from "chess.js";
import { ContentPage } from "@/components/content-page";
import { Diagram } from "@/components/learn/diagram";
import { PrintButton } from "@/components/learn/print-button";
import { pos } from "@/lib/learn/curriculum/helpers";
import { START_FEN, movesFrom } from "@/lib/learn/rules";

export const metadata: Metadata = {
  title: "Chess cheat sheet: how every piece moves",
  description:
    "Every chess piece and rule on one page: how each piece moves and captures, what it's worth, castling, promotion, en passant, check, checkmate and stalemate.",
  alternates: { canonical: "/learn/cheat-sheet" },
};

const PIECES: { id: string; name: string; worth: string; fen: string; from: Square; text: string }[] = [
  {
    id: "pawn",
    name: "Pawn",
    worth: "1 point",
    fen: pos({ e2: "P", d3: "n" }),
    from: "e2",
    text: "Moves straight forward one square, or two on its first move. Captures one square diagonally forward. Never moves backward.",
  },
  {
    id: "knight",
    name: "Knight",
    worth: "3 points",
    fen: pos({ d4: "N" }),
    from: "d4",
    text: "Moves in an L: two squares one way, then one to the side. The only piece that jumps over others.",
  },
  {
    id: "bishop",
    name: "Bishop",
    worth: "3 points",
    fen: pos({ d4: "B" }),
    from: "d4",
    text: "Moves any distance diagonally, so it always stays on squares of one colour.",
  },
  {
    id: "rook",
    name: "Rook",
    worth: "5 points",
    fen: pos({ d4: "R" }),
    from: "d4",
    text: "Moves any distance straight: up, down, left or right.",
  },
  {
    id: "queen",
    name: "Queen",
    worth: "9 points",
    fen: pos({ d4: "Q" }),
    from: "d4",
    text: "A rook and a bishop in one: any distance in a straight line or diagonally. The strongest piece.",
  },
  {
    id: "king",
    name: "King",
    worth: "Can't be traded",
    fen: pos({ d4: "K" }),
    from: "d4",
    text: "Moves one square in any direction. It can never move to a square that's attacked. Lose it and you lose the game.",
  },
];

const RULES: { id: string; name: string; fen: string; dots?: Square[]; rings?: Square[]; text: React.ReactNode }[] = [
  {
    id: "setup",
    name: "Setting up",
    fen: START_FEN,
    text: "White square in each player's bottom-right corner. Rooks in the corners, then knights, then bishops. The queen goes on her own colour (white queen on d1, black on d8). White moves first.",
  },
  {
    id: "castling",
    name: "Castling",
    fen: pos({ e1: "K", h1: "R", a1: "R" }, "w", "KQ"),
    dots: ["g1", "c1"],
    text: "Once per game the king moves two squares toward a rook, and the rook jumps to the other side of it. Only if neither has moved, the squares between are empty, and the king is not in check and doesn't pass through or land on an attacked square.",
  },
  {
    id: "promotion",
    name: "Promotion",
    fen: pos({ b7: "P", e1: "K", e8: "k" }),
    dots: ["b8"],
    text: "A pawn that reaches the far end becomes a queen, rook, bishop or knight. Almost always a queen.",
  },
  {
    id: "en-passant",
    name: "En passant",
    fen: pos({ e5: "P", d5: "p" }, "w", "-", "d6"),
    dots: ["d6"],
    rings: ["d5"],
    text: "If a pawn moves two squares and lands right beside an enemy pawn, that pawn may capture it as if it had moved one. Only on the very next move.",
  },
  {
    id: "check",
    name: "Check",
    fen: pos({ e8: "k", e1: "R", a1: "K" }),
    rings: ["e8"],
    text: "A king that is attacked is in check. You must get out of it at once: move the king, block the attack, or capture the attacker.",
  },
  {
    id: "checkmate",
    name: "Checkmate",
    fen: pos({ g8: "k", f7: "p", g7: "p", h7: "p", a8: "R", c1: "K" }),
    rings: ["g8"],
    text: "Check with no way out. The game is over and the side that gave mate wins.",
  },
  {
    id: "stalemate",
    name: "Stalemate",
    fen: pos({ a8: "k", b6: "Q", c7: "K" }, "b"),
    text: "No legal move but not in check. The game is a draw, so when you're winning, leave the other king a square.",
  },
];

const DRAWS = [
  "Stalemate.",
  "Neither side has enough pieces to mate (for example king against king, or king and bishop against king).",
  "The same position three times.",
  "50 moves each without a capture or a pawn move.",
  "Both players agree.",
];

export default function CheatSheetPage() {
  return (
    <ContentPage
      path="/learn/cheat-sheet"
      crumb="Cheat sheet"
      title="Chess cheat sheet"
      dek={
        <>
          <p>
            Every piece and rule on one page. To learn them by playing, start{" "}
            <Link href="/learn" className="link">
              Noob Mode
            </Link>
            .
          </p>
          <div className="mt-3 flex justify-center">
            <PrintButton label="Print the cheat sheet" />
          </div>
        </>
      }
      toc={[
        { id: "pieces", label: "The pieces" },
        ...RULES.map((r) => ({ id: r.id, label: r.name })),
        { id: "draws", label: "Draws" },
      ]}
    >
      <h2 id="pieces">The pieces</h2>
      <div className="not-prose mt-4 grid grid-cols-2 gap-3 sm:gap-4 print:grid-cols-3">
        {PIECES.map((p) => {
          const moves = movesFrom(p.fen, p.from);
          const caps = p.id === "pawn" ? (["d3"] as Square[]).filter((s) => moves.includes(s)) : [];
          return (
            <section key={p.id} id={p.id} className="well scroll-mt-28 p-2 sm:p-3">
              <Diagram fen={p.fen} dots={moves.filter((s) => !caps.includes(s))} rings={caps} label={`${p.name} moves`} />
              <h3 className="font-display mt-2 flex flex-wrap items-baseline justify-between gap-x-2 text-lg text-ink sm:mt-3 sm:text-xl">
                {p.name} <span className="text-sm text-muted">{p.worth}</span>
              </h3>
              <p className="mt-1 text-sm leading-snug text-ink-2 sm:text-[0.95rem]">{p.text}</p>
            </section>
          );
        })}
      </div>

      <div className="print:grid print:grid-cols-2 print:gap-x-8">
        {RULES.map((r) => (
          <section key={r.id}>
            <h2 id={r.id}>{r.name}</h2>
            <div className="grid items-start gap-4 sm:grid-cols-[12rem_1fr] print:grid-cols-[6.5rem_1fr] print:gap-3">
              <Diagram fen={r.fen} dots={r.dots} rings={r.rings} label={r.name} className="max-w-[12rem]" />
              <p className="!mt-0 print:text-sm">{r.text}</p>
            </div>
          </section>
        ))}
        <section>
          <h2 id="draws">Draws</h2>
          <ul className="print:text-sm">
            {DRAWS.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </section>
      </div>
      <p className="print:hidden">
        Ready to try it? <Link href="/learn/play">Play the computer</Link> or{" "}
        <Link href="/">solve today&apos;s puzzles</Link>.
      </p>
    </ContentPage>
  );
}
