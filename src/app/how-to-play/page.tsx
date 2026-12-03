import type { Metadata } from "next";
import Link from "next/link";
import { PENALTY, SLOTS } from "@/lib/site";
import { ContentPage } from "@/components/content-page";

export const metadata: Metadata = {
  title: "How to Play Daily Chess Puzzles",
  description:
    "How the six daily chess puzzles work: moving pieces, the Start button, the clock and time penalties, hints, the daily, weekly and all-time leaderboards, streaks and streak freezes, and practising past sets.",
  alternates: { canonical: "/how-to-play" },
};

const TOC = [
  { id: "daily-set", label: "The daily set" },
  { id: "moving", label: "Moving pieces" },
  { id: "solving", label: "What counts as solved" },
  { id: "clock", label: "The clock and penalties" },
  { id: "hints", label: "Hints and giving up" },
  { id: "leaderboard", label: "The leaderboard" },
  { id: "streaks", label: "Streaks and freezes" },
  { id: "archive", label: "Practising past sets" },
  { id: "tips", label: "Tips" },
];

const s = (ms: number) => `${ms / 1000} seconds`;

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded-md border-2 border-edge bg-card px-1.5 py-0.5 font-mono text-[0.8em] font-bold text-ink shadow-[0_2px_0_var(--edge)]">
      {children}
    </kbd>
  );
}

export default function HowToPlayPage() {
  return (
    <ContentPage
      path="/how-to-play"
      crumb="How to play"
      eyebrow="Guide"
      title="How to play"
      toc={TOC}
      dek={
        <p>
          Six puzzles a day, the same for everyone, from an easy warm-up to a real test. Here is everything you need
          to know, from moving the pieces to keeping your streak alive.
        </p>
      }
    >
      <h2 id="daily-set">The daily set</h2>
      <p>
        A new set of six chess puzzles goes live every day at <strong>00:00 UTC</strong>. Everyone in the world gets
        the same six positions, so you can compare times with friends and see how you stack up on the leaderboard.
      </p>
      <p>The puzzles rise in difficulty through the set:</p>
      <ol className="!my-5 !list-none space-y-2 !pl-0">
        {SLOTS.map((slot) => (
          <li key={slot.slot} className="!my-0 flex items-center gap-3">
            <span
              aria-hidden="true"
              className={`tabular grid size-8 shrink-0 place-items-center rounded-lg border-2 border-edge font-display text-sm font-extrabold shadow-[0_2px_0_var(--edge)] ${
                slot.slot === 6 ? "text-on-lvl-6" : "text-[#14152b]"
              }`}
              style={{ background: slot.color }}
            >
              {slot.slot}
            </span>
            <span>
              <strong>{slot.label}</strong>
              {slot.slot === 1 && ": a short warm-up, often a mate in one or a loose piece"}
              {slot.slot === 6 && ": long, precise lines that would challenge a strong club player"}
            </span>
          </li>
        ))}
      </ol>
      <p>
        You can solve them in any order. Each puzzle comes from a real game in the Lichess open database, so the
        positions are the kind you will meet over the board, not composed studies.
      </p>

      <h2 id="moving">Moving pieces</h2>
      <p>
        Every puzzle starts with your opponent&rsquo;s move, played automatically and highlighted on the board. Then
        it&rsquo;s your turn. The board is turned so that the side you play is at the bottom.
      </p>
      <ul>
        <li>
          <strong>Click</strong> a piece, then click the square you want to move it to. Legal destinations are marked
          with dots.
        </li>
        <li>
          <strong>Drag</strong> a piece and drop it on its new square, if you prefer.
        </li>
        <li>
          <strong>Right-click and drag</strong> to draw arrows; right-click a square to circle it. Use them to plan a
          line before you commit. Any click on the board clears them.
        </li>
        <li>
          <strong>Type</strong> a move in the box under the buttons if you&apos;d rather not use the mouse. Standard
          notation (<code>Nf3</code>, <code>exd5</code>, <code>O-O</code>, <code>e8=Q</code>) and coordinates (
          <code>g1f3</code>) both work.
        </li>
        <li>
          When a pawn reaches the last rank you choose what it becomes: queen, rook, bishop or knight.
        </li>
        <li>
          Keyboard: <Kbd>H</Kbd> asks for a hint. Once a puzzle is over, <Kbd>←</Kbd> and <Kbd>→</Kbd> step through the
          solution, and <Kbd>N</Kbd> or <Kbd>Enter</Kbd> moves on to the next
          puzzle once one is finished, and <Kbd>Esc</Kbd> cancels a selection.
        </li>
      </ul>
      <p>
        When a puzzle needs more than one move from you, your opponent answers each correct move automatically.
        Keep going until the line is complete.
      </p>

      <h2 id="solving">What counts as solved</h2>
      <p>
        A puzzle is solved when you play every move of its winning line. If you play a different move, it counts as a
        mistake and you try again from the same position; the puzzle doesn&rsquo;t end.
      </p>
      <p>
        One exception: <strong>any checkmate counts</strong>. If a puzzle ends in mate and you find a different move
        that also mates on the final move, you get full credit.
      </p>

      <h2 id="clock">The clock and penalties</h2>
      <p>
        Nothing runs until you press <strong>Start solving</strong>, and the positions stay hidden until then, so
        nobody gets a head start. After that each puzzle has its own clock. It starts when you open the puzzle and
        stops when you solve it, so the time you spend between puzzles doesn&rsquo;t count. Your result for the day is
        the total of all six clocks plus any penalties.
      </p>
      <div className="my-6 overflow-hidden rounded-2xl border-2 border-edge shadow-[3px_3px_0_var(--edge)]">
        <table className="w-full text-left text-sm">
          <thead className="border-b-2 border-edge bg-paper-2 text-[0.8rem] text-muted">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                What happened
              </th>
              <th scope="col" className="px-4 py-2.5 text-right font-semibold">
                Added to your time
              </th>
            </tr>
          </thead>
          <tbody className="bg-card font-semibold text-ink-2 [&>tr:nth-child(even)]:bg-paper/50">
            <tr>
              <td className="px-4 py-3">Wrong move</td>
              <td className="tabular px-4 py-3 text-right font-mono font-bold text-ink">+{s(PENALTY.mistake)}</td>
            </tr>
            <tr>
              <td className="px-4 py-3">Each hint</td>
              <td className="tabular px-4 py-3 text-right font-mono font-bold text-ink">+{s(PENALTY.hint)}</td>
            </tr>
            <tr>
              <td className="px-4 py-3">Reveal the solution</td>
              <td className="px-4 py-3 text-right text-ink-2">
                <span className="tabular font-mono font-bold text-ink">+{s(PENALTY.reveal)}</span>, and the puzzle counts as unsolved
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Penalties mean guessing rarely pays. A careful 40 seconds usually beats a fast 15 seconds with two wrong
        moves.
      </p>

      <h2 id="hints">Hints and giving up</h2>
      <p>
        Stuck? The first hint highlights the piece that should move. A second hint shows the move itself with an
        arrow. Each one adds {s(PENALTY.hint)} to your time, and the puzzle still counts as solved once you play the
        line.
      </p>
      <p>
        If you want to move on, you can reveal the solution. The board plays out the answer, you get a{" "}
        {s(PENALTY.reveal)} penalty, and that puzzle won&rsquo;t count toward your solved total. Everything is
        checked on our server, so the answer to today&rsquo;s puzzles never reaches your browser before you&rsquo;ve
        finished them.
      </p>

      <h2 id="leaderboard">The leaderboard</h2>
      <p>
        Finish all six puzzles and your result joins that day&rsquo;s{" "}
        <Link href="/leaderboard">leaderboard</Link>. Players are ranked first by{" "}
        <strong>how many puzzles they solved</strong>, then by <strong>total time</strong> including penalties. Six
        solved in four minutes beats five solved in two.
      </p>
      <p>
        Guests can play every day, but to appear on the leaderboard you need a free account with a username. Each
        past day keeps its own leaderboard, linked from that day&rsquo;s page in the archive.
      </p>
      <p>
        Two more boards add up the days. <strong>This week</strong> covers Saturday to Friday (UTC) and ranks by
        puzzles solved, then total time across the week. <strong>All time</strong> uses your average per day: puzzles
        solved first, then average time. Every board can be narrowed to your country or to the players you follow.
      </p>

      <h2 id="streaks">Streaks and freezes</h2>
      <p>
        Your streak is the number of days in a row you&rsquo;ve finished the daily set. Finishing means reaching the
        end of all six puzzles; revealed puzzles still count toward finishing, they just don&rsquo;t count as solved.
      </p>
      <p>
        Life happens, so streaks come with <strong>freezes</strong>. You earn one freeze every time your streak
        reaches a multiple of five days (5, 10, 15 and so on), and you can hold up to two. If you miss a day, a
        freeze is used automatically the next time you finish a set, and your streak carries on. Miss more days than
        you have freezes and the streak starts again from one.
      </p>
      <p>
        Days are counted in UTC, the same clock that releases each new set. Your streak, best streak and history
        live on your <Link href="/stats">stats page</Link>.
      </p>

      <h2 id="archive">Practising past sets</h2>
      <p>
        Every previous day is in the <Link href="/puzzles">archive</Link>. You can play any past set as practice:
        the board, hints and checking work the same way, but archive runs don&rsquo;t affect your streak or any
        leaderboard. Each day&rsquo;s page also lists the six puzzles with their ratings, themes and full solutions
        tucked behind a spoiler, plus a link to the original game.
      </p>
      <p>
        Want to drill one idea? <Link href="/themes">Browse puzzles by theme</Link>, from mate in one to rook
        endgames.
      </p>

      <h2 id="tips">Tips</h2>
      <ul>
        <li>Before every move, look at checks, captures and threats, for both sides.</li>
        <li>Ask what your opponent&rsquo;s last move changed. It often created the weakness you need.</li>
        <li>In longer puzzles, play the first move only once you&rsquo;ve seen how the line ends.</li>
        <li>Draw arrows. Seeing the line on the board makes it easier to spot the defence you missed.</li>
        <li>Missed one? Tomorrow its solution is on the day&rsquo;s archive page. Replaying it is the fastest way to learn.</li>
      </ul>
    </ContentPage>
  );
}
