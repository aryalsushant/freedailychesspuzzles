import type { Metadata } from "next";
import Link from "next/link";
import { PENALTY, SLOTS } from "@/lib/site";
import { ContentPage } from "@/components/content-page";

export const metadata: Metadata = {
  title: "How to Play Daily Chess Puzzles",
  description:
    "Rules for the six daily chess puzzles: moving pieces, the clock, time penalties, hints, leaderboards, streaks and freezes, and replaying old sets.",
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
  { id: "noob-mode", label: "New to chess" },
];

const s = (ms: number) => `${ms / 1000} seconds`;

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="font-display inline-grid min-w-6 place-items-center rounded-md border-2 border-ui bg-card px-1 text-[0.8em] text-ink shadow-[0_2px_0_var(--ui)]">
      {children}
    </kbd>
  );
}

function Cost({ what, cost, note }: { what: string; cost: string; note?: string }) {
  return (
    <li className="well !my-0 flex items-center justify-between gap-3 px-4 py-2.5">
      <span>
        <span className="font-semibold text-ink">{what}</span>
        {note && <span className="block text-sm text-muted">{note}</span>}
      </span>
      <span className="font-display tabular text-xl text-bad">{cost}</span>
    </li>
  );
}

export default function HowToPlayPage() {
  return (
    <ContentPage
      path="/how-to-play"
      crumb="How to play"
      title="How to play"
      toc={TOC}
      dek={<p>Six puzzles a day, easiest first. Lowest total time wins.</p>}
    >
      <h2 id="daily-set">The daily set</h2>
      <p>
        A new set goes up every day at <strong>00:00 UTC</strong>, the same for everyone. Puzzle 1 is usually a one- or
        two-move tactic. Puzzle 6 is a long line rated 2300 or higher.
      </p>
      <ol className="!my-5 grid !list-none grid-cols-3 gap-2 !pl-0 sm:grid-cols-6">
        {SLOTS.map((slot) => (
          <li key={slot.slot} className="!my-0 text-center">
            <span
              className="font-display mx-auto grid size-11 place-items-center rounded-[10px] border-[2.5px] border-ui text-lg text-ui shadow-[inset_0_2px_0_rgb(255_255_255/0.45),0_3px_0_var(--ui)]"
              style={{ background: slot.color }}
            >
              {slot.slot}
            </span>
            <span className="mt-1.5 block text-xs font-semibold text-ink-2">{slot.label}</span>
          </li>
        ))}
      </ol>
      <p>
        Each puzzle unlocks when you finish the one before it. They all come from real games in the Lichess open
        database.
      </p>

      <h2 id="moving">Moving pieces</h2>
      <p>
        Your opponent&rsquo;s move is played for you first. Your side is at the bottom of the board.
      </p>
      <ul>
        <li>Click a piece, then a square. Dots mark the legal squares.</li>
        <li>Or drag the piece.</li>
        <li>
          Or type the move under the buttons: <code>Nf3</code>, <code>exd5</code>, <code>O-O</code>, <code>e8=Q</code>,
          or <code>g1f3</code>.
        </li>
        <li>Right-click and drag to draw an arrow. Right-click a square to circle it.</li>
      </ul>
      <p>
        Keys: <Kbd>H</Kbd> hint, <Kbd>N</Kbd> or <Kbd>Enter</Kbd> next puzzle, <Kbd>←</Kbd> <Kbd>→</Kbd> step through a
        solution, <Kbd>Esc</Kbd> drop the selected piece.
      </p>

      <h2 id="solving">Solving</h2>
      <p>
        Play every move of the line and the puzzle is solved. Your opponent answers each correct move by itself. After a
        wrong move you stay in the same position and try again.
      </p>
      <p>
        When the line ends in mate, any mating last move counts, even one the line doesn&rsquo;t have.
      </p>

      <h2 id="clock">Time and penalties</h2>
      <p>
        The clock starts when you press <strong>Play</strong>; the positions stay hidden until then. Each puzzle is timed
        from when it opens until you solve it. Your score is the six times added up, plus:
      </p>
      <ul className="!my-5 !list-none space-y-2 !pl-0">
        <Cost what="Wrong move" cost={`+${s(PENALTY.mistake)}`} />
        <Cost what="Hint" cost={`+${s(PENALTY.hint)}`} />
        <Cost what="Show solution" cost={`+${s(PENALTY.reveal)}`} note="The puzzle also counts as not solved." />
      </ul>

      <h2 id="hints">Hints and solutions</h2>
      <p>
        The first hint lights up the piece to move. The second draws the move as an arrow. Solving with hints still
        counts as solved.
      </p>
      <p>
        <strong>Solution</strong> plays the answer for you, and the puzzle counts as not solved. The answers to
        today&rsquo;s puzzles stay on the server until you finish each one, so they can&rsquo;t be read from the page.
      </p>

      <h2 id="leaderboard">Leaderboards</h2>
      <p>
        Finish all six to get on the <Link href="/leaderboard">leaderboard</Link>. More puzzles solved ranks higher;
        ties go to the faster time. Guests show up on the daily board as Anonymous. The weekly, all-time and streak boards need an account with a username.
      </p>
      <p>
        There are four boards. Today covers today&rsquo;s set (past days have their own, linked from the archive). This
        week runs Saturday to Friday, UTC. All time uses your average per day. Streaks lists the longest current streaks.
        Any board can be narrowed to one country or to the players you follow.
      </p>

      <h2 id="streaks">Streaks</h2>
      <p>
        Your streak is how many days in a row you&rsquo;ve finished the set. A puzzle you gave up on still counts as
        finished.
      </p>
      <p>
        Finishing a new level in <Link href="/learn">Noob Mode</Link> also counts for the day.
      </p>
      <p>
        Every 5 days of streak earns a <strong>freeze</strong>, and you can hold 2. Miss a day and the next set you
        finish uses one, so the streak carries on. With no freeze left it goes back to 1. Days are UTC days. Your streak
        and history are on the <Link href="/stats">stats page</Link>.
      </p>

      <h2 id="archive">Past sets</h2>
      <p>
        Every old set is in the <Link href="/puzzles">archive</Link>. They play the same way but don&rsquo;t count for
        streaks or leaderboards. Each day&rsquo;s page has the six puzzles with ratings, themes, solutions and a link to
        the game they came from. Puzzles are also sorted <Link href="/themes">by theme</Link>.
      </p>

      <h2 id="noob-mode">New to chess</h2>
      <p>
        If you don&rsquo;t know how the pieces move yet, start with <Link href="/learn">Noob Mode</Link>: 28 short
        levels, from the starting position to a full game against the computer. Each level is a few minutes of tapping
        squares and playing moves. The first two need no account; a free account keeps the rest.
      </p>
      <p>
        Already know the moves? Keep the <Link href="/learn/cheat-sheet">cheat sheet</Link> open (or print it), and try a
        practice game against <Link href="/learn/play">the computer</Link>.
      </p>
    </ContentPage>
  );
}
