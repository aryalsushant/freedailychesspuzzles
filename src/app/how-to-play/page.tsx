import type { Metadata } from "next";
import Link from "next/link";
import { PENALTY, SLOTS } from "@/lib/site";
import { ContentPage } from "@/components/content-page";

export const metadata: Metadata = {
  title: "How to Play Daily Chess Puzzles",
  description:
    "How the six daily chess puzzles work: moving pieces, the Play button, the clock and time penalties, hints, the daily, weekly and all-time leaderboards, streaks and streak freezes, and practising past sets.",
  alternates: { canonical: "/how-to-play" },
};

const TOC = [
  { id: "daily-set", label: "The daily set" },
  { id: "moving", label: "Moving pieces" },
  { id: "solving", label: "Solving" },
  { id: "clock", label: "Time and penalties" },
  { id: "hints", label: "Hints and solutions" },
  { id: "leaderboard", label: "Leaderboards" },
  { id: "streaks", label: "Streaks" },
  { id: "archive", label: "Past sets" },
];

const s = (ms: number) => `${ms / 1000} seconds`;

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-line-2 px-1.5 py-0.5 text-[0.8em] text-ink">
      {children}
    </kbd>
  );
}

export default function HowToPlayPage() {
  return (
    <ContentPage
      path="/how-to-play"
      crumb="How to play"
      title="How to play"
      toc={TOC}
      dek={<p>Solve six chess puzzles in order, as fast as you can. A new set comes out every day.</p>}
    >
      <h2 id="daily-set">The daily set</h2>
      <p>
        A new set of six puzzles comes out every day at <strong>00:00 UTC</strong>. Everyone gets the same puzzles. They
        get harder as you go:
      </p>
      <ol className="!my-5 !list-none space-y-2 !pl-0">
        {SLOTS.map((slot) => (
          <li key={slot.slot} className="!my-0 flex items-center gap-3">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: slot.color }} />
            <span>
              <strong>{slot.slot}. {slot.label}</strong>
              {slot.slot === 1 && ", usually one or two moves"}
              {slot.slot === 6 && ", long lines that test strong club players"}
            </span>
          </li>
        ))}
      </ol>
      <p>
        You play them in order: each puzzle unlocks when you finish the one before it. All puzzles come from real games in
        the Lichess open database.
      </p>

      <h2 id="moving">Moving pieces</h2>
      <p>
        Each puzzle starts with your opponent&rsquo;s move, played for you. Then it&rsquo;s your turn. Your side is at the
        bottom of the board.
      </p>
      <ul>
        <li>
          <strong>Click</strong> a piece, then the square to move it to. Legal squares are marked with dots.
        </li>
        <li>
          <strong>Drag</strong> a piece to its new square.
        </li>
        <li>
          <strong>Type</strong> a move in the box under the buttons, in standard notation (<code>Nf3</code>,{" "}
          <code>exd5</code>, <code>O-O</code>, <code>e8=Q</code>) or as coordinates (<code>g1f3</code>).
        </li>
        <li>
          <strong>Right-click</strong> and drag to draw arrows, or right-click a square to circle it.
        </li>
      </ul>
      <p>
        Keys: <Kbd>H</Kbd> hint, <Kbd>N</Kbd> or <Kbd>Enter</Kbd> next puzzle, <Kbd>←</Kbd> <Kbd>→</Kbd> step through a
        solution, <Kbd>Esc</Kbd> cancel a selection.
      </p>

      <h2 id="solving">Solving</h2>
      <p>
        A puzzle is solved when you play every move of its line. Your opponent replies automatically after each correct
        move. A wrong move counts as a mistake and you try again from the same position.
      </p>
      <p>
        If the puzzle ends in checkmate, any move that mates on the last move is accepted, even if it isn&rsquo;t the one
        in the line.
      </p>

      <h2 id="clock">Time and penalties</h2>
      <p>
        The clock starts when you press <strong>Play</strong>. Until then the positions are hidden. Each puzzle is timed
        from when it opens to when you solve it, and your result is the total of the six times plus penalties:
      </p>
      <div className="my-6 overflow-hidden rounded-lg border border-line">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-paper-2 text-[0.8rem] text-muted">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Action
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                Penalty
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line bg-card text-ink-2">
            <tr>
              <td className="px-4 py-3">Wrong move</td>
              <td className="tabular px-4 py-3 text-right text-ink">+{s(PENALTY.mistake)}</td>
            </tr>
            <tr>
              <td className="px-4 py-3">Hint</td>
              <td className="tabular px-4 py-3 text-right text-ink">+{s(PENALTY.hint)}</td>
            </tr>
            <tr>
              <td className="px-4 py-3">Show solution</td>
              <td className="px-4 py-3 text-right text-ink">
                <span className="tabular">+{s(PENALTY.reveal)}</span>, and the puzzle counts as not solved
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="hints">Hints and solutions</h2>
      <p>
        The first hint highlights the piece to move. The second shows the move with an arrow. A puzzle solved with hints
        still counts as solved.
      </p>
      <p>
        <strong>Solution</strong> plays out the answer. The puzzle then counts as not solved. Today&rsquo;s answers are
        checked on the server and never sent to your browser before you finish a puzzle.
      </p>

      <h2 id="leaderboard">Leaderboards</h2>
      <p>
        Finish all six puzzles to appear on the <Link href="/leaderboard">leaderboard</Link>. Players are ranked by
        puzzles solved, then by total time. You need a free account with a username to appear.
      </p>
      <ul>
        <li>
          <strong>Today</strong>: today&rsquo;s set. Past days keep their own boards, linked from the archive.
        </li>
        <li>
          <strong>This week</strong>: Saturday to Friday (UTC), puzzles solved then total time.
        </li>
        <li>
          <strong>All time</strong>: average puzzles solved per day, then average time.
        </li>
        <li>
          <strong>Streaks</strong>: the longest current streaks.
        </li>
      </ul>
      <p>Each board can be filtered by country or to the players you follow.</p>

      <h2 id="streaks">Streaks</h2>
      <p>
        Your streak is the number of days in a row you&rsquo;ve finished the set. Puzzles where you showed the solution
        still count as finished.
      </p>
      <p>
        You earn a <strong>streak freeze</strong> every 5 days of streak, up to 2. If you miss a day, a freeze is used the
        next time you finish a set and your streak continues. Without a freeze, it resets to 1. Days are counted in UTC.
        Your streak and history are on your <Link href="/stats">stats page</Link>.
      </p>

      <h2 id="archive">Past sets</h2>
      <p>
        Every previous set is in the <Link href="/puzzles">archive</Link>. Past sets play the same way but don&rsquo;t
        count toward your streak or any leaderboard. Each day&rsquo;s page lists the six puzzles with their ratings,
        themes, solutions and a link to the original game. You can also <Link href="/themes">browse puzzles by theme</Link>.
      </p>
    </ContentPage>
  );
}
