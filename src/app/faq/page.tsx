import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import { JsonLd } from "@/components/json-ld";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers about Free Daily Chess Puzzles: is it really free, why six puzzles, where the puzzles come from, ratings, time zones, streaks, accounts, privacy and playing on mobile.",
  alternates: { canonical: "/faq" },
};

const FAQ: { q: string; a: string[] }[] = [
  {
    q: "Is it free?",
    a: ["Yes. The daily set, the archive, leaderboards and streaks are all free, with no limit on how many puzzles you play. There is no paid version."],
  },
  {
    q: "Why six puzzles?",
    a: [
      "Six covers the range from a one-move warm-up to a hard master-level line, and takes about ten minutes. Everyone gets the same six, so times can be compared.",
      "The archive has every previous set if you want more.",
    ],
  },
  {
    q: "Where do the puzzles come from?",
    a: [
      "The Lichess puzzle database, which Lichess publishes under the CC0 licence. Each puzzle comes from a real game on Lichess and was checked with a chess engine.",
      "We pick puzzles that many players have already tried and vary the themes from day to day.",
    ],
  },
  {
    q: "What do the ratings mean?",
    a: [
      "They are Lichess puzzle ratings. A puzzle rated 1500 is solved about half the time by players rated around 1500. The six slots go from Beginner (950 or lower) through Easy, Intermediate, Advanced and Expert to Master (2300 and up).",
      "Puzzle ratings are not the same as playing ratings.",
    ],
  },
  {
    q: "When does the new set come out?",
    a: ["Every day at 00:00 UTC, for everyone at once. Streaks and leaderboards use UTC days too."],
  },
  {
    q: "When does the clock start?",
    a: [
      "When you press Play. The positions are hidden until then. Each puzzle is timed from when it opens until you solve it, so time between puzzles doesn't count.",
    ],
  },
  {
    q: "Can I skip a puzzle?",
    a: ["No. Puzzles are played in order, and each one unlocks when you finish the one before. If you're stuck, use a hint or show the solution."],
  },
  {
    q: "How are the leaderboards ranked?",
    a: [
      "By puzzles solved, then total time. Time is the sum of the six puzzle times plus penalties: 10 seconds per wrong move, 15 seconds per hint and 60 seconds for showing a solution, which also marks the puzzle as not solved.",
      "This week (Saturday to Friday, UTC) adds up the week's sets. All time uses your average per day.",
    ],
  },
  {
    q: "How do streaks and freezes work?",
    a: [
      "Your streak counts the days in a row you finished the set. You earn a freeze every 5 days of streak and can hold 2. A missed day uses a freeze the next time you finish a set. Without one, the streak resets.",
      "Past sets from the archive don't count toward your streak.",
    ],
  },
  {
    q: "My move also wins. Why was it marked wrong?",
    a: [
      "Each puzzle has one line that the engine found clearly best. Other moves count as mistakes, even good ones. The exception is checkmate: if the puzzle ends in mate, any mating last move is accepted.",
    ],
  },
  {
    q: "Do I need an account?",
    a: [
      "No. Guests can play every day, and progress is saved in the browser. An account keeps your streak and history across devices and gives you a username for the leaderboard. Today's result carries over when you sign up.",
    ],
  },
  {
    q: "What data do you keep?",
    a: [
      "Your email if you create an account, your username and optional country, and your puzzle results. No ads and no third-party trackers. Details are on the privacy page.",
    ],
  },
  {
    q: "Does it work on phones?",
    a: ["Yes, in any modern mobile browser. Tap a piece and then a square, or drag it. There's no app to install."],
  },
  {
    q: "Where are the solutions?",
    a: [
      "For past sets, on each day's archive page, along with a link to the original game. Today's solutions appear once you finish or show a puzzle, and on the archive page the next day.",
    ],
  },
];

export default function FaqPage() {
  return (
    <ContentPage
      path="/faq"
      crumb="FAQ"
      title="Frequently asked questions"
      dek={
        <p>
          The full rules are on{" "}
          <Link href="/how-to-play" className="link">
            How to play
          </Link>
          .
        </p>
      }
    >
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a.join("\n\n") },
          })),
        }}
      />
      <div className="divide-y divide-line">
        {FAQ.map((f, i) => (
          <section key={i} aria-labelledby={`q${i}`} className="py-5">
            <h2 id={`q${i}`} className="!mt-0 !mb-2 !text-[1.2rem]">
              {f.q}
            </h2>
            <div>
              {f.a.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </ContentPage>
  );
}
