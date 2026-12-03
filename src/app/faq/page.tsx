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
    q: "Is it really free?",
    a: [
      "Yes. Every daily set, the full archive, the leaderboards and streak tracking are free, with no limit on how many puzzles you can play. There is no paid tier and nothing is locked behind one.",
    ],
  },
  {
    q: "Why six puzzles a day?",
    a: [
      "Six is enough to cover the whole range, from a one-move warm-up to a genuinely hard master-level line, and short enough to finish over a coffee. One fixed set for everyone also makes the day feel like an event: you can compare times with friends and talk about the tough one.",
      "If you want more, the archive has every previous day, and you can play as many as you like.",
    ],
  },
  {
    q: "Where do the puzzles come from?",
    a: [
      "From the Lichess puzzle database, which Lichess publishes under the CC0 public-domain licence. Each puzzle was extracted from a real game played on Lichess and checked with a chess engine to make sure the solution is the only clear way to win.",
      "We pick well-tested puzzles that thousands of players have already tried, and choose each day's six so that the themes vary from day to day.",
    ],
  },
  {
    q: "What do the difficulty ratings mean?",
    a: [
      "Each puzzle has a rating on the Lichess puzzle scale, which works like a player rating: a puzzle rated 1500 is one that players around 1500 solve about half the time. The six daily slots move from Beginner (950 or lower) through Easy, Intermediate, Advanced and Expert to Master (2400 and up).",
      "Puzzle ratings are not the same as your playing rating, so don't worry if the last two feel hard. They're meant to.",
    ],
  },
  {
    q: "When does the new set come out?",
    a: [
      "Every day at 00:00 UTC, for everyone at the same moment. Depending on where you live that is in the evening (the Americas), around midnight (UK and western Europe) or in the morning (Asia and Australia). Streaks and leaderboards use the same UTC day.",
    ],
  },
  {
    q: "How do streaks and streak freezes work?",
    a: [
      "Your streak counts the consecutive days on which you finished the daily set. You earn a streak freeze each time your streak reaches a multiple of five days, and you can hold two at once. If you miss a day, a freeze is used automatically when you next finish a set, so your streak survives. Without a freeze, a missed day resets it.",
      "Playing past sets from the archive is practice only and doesn't count toward your streak.",
    ],
  },
  {
    q: "How is the leaderboard ranked?",
    a: [
      "By the number of puzzles solved first, then by total time. Your time is the sum of the six puzzle clocks plus penalties: 10 seconds per wrong move, 15 seconds per hint and 60 seconds for revealing a solution, which also marks that puzzle unsolved.",
      "The This week board (Saturday to Friday, UTC) adds up the week's sets the same way. The All time board uses your average per day.",
    ],
  },
  {
    q: "When does my clock start?",
    a: [
      "When you press Start solving. Until then the clock is stopped and today's positions stay hidden. Each puzzle is then timed from the moment it opens until you solve it, so time between puzzles doesn't count.",
    ],
  },
  {
    q: "I found a different winning move. Why wasn't it accepted?",
    a: [
      "Puzzles follow the line the engine found to be clearly best, and other moves count as mistakes even if they also look good, because they often allow a defence. The one exception is checkmate: if a puzzle ends in mate and your final move also mates, it counts.",
    ],
  },
  {
    q: "Do I need an account?",
    a: [
      "No. You can play straight away as a guest, and your progress for the day is saved in your browser. A free account keeps your streak and history across devices and lets you pick a username for the leaderboard. If you create one after playing, the day's progress comes with you.",
    ],
  },
  {
    q: "What data do you keep about me?",
    a: [
      "Only what the game needs: your email address if you create an account, your username and optional country, and your puzzle results (moves checked, times, hints and streaks). We don't run ads or third-party trackers. The privacy page has the details.",
    ],
  },
  {
    q: "Does it work on my phone?",
    a: [
      "Yes. The site is built for touch screens as well as mice: tap a piece and then its destination, or drag it. It works in any modern mobile browser, with no app to install. You can add it to your home screen from your browser's share or menu options.",
    ],
  },
  {
    q: "Can I see the solutions?",
    a: [
      "For past days, yes. Each day's archive page shows the six puzzles with their solutions hidden behind a spoiler, plus a link to the original game on Lichess. Today's solutions are only shown once you finish or reveal a puzzle, and appear on the archive page after the next set goes live.",
    ],
  },
];

export default function FaqPage() {
  return (
    <ContentPage
      path="/faq"
      crumb="FAQ"
      eyebrow="Help"
      title="Frequently asked questions"
      dek={
        <p>
          Quick answers about the daily puzzles, streaks and accounts. For the full rules, read{" "}
          <Link href="/how-to-play" className="link">
            how to play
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
      <div className="divide-y-2 divide-line">
        {FAQ.map((f, i) => (
          <section key={i} aria-labelledby={`q${i}`} className="py-6">
            <h2 id={`q${i}`} className="!mt-0 !mb-2 flex items-start gap-3 !text-[1.3rem]">
              <span
                aria-hidden="true"
                className="tabular mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border-2 border-edge font-mono text-xs font-bold text-[#14152b]"
                style={{ background: `var(--lvl-${(i % 5) + 1})` }}
              >
                {i + 1}
              </span>
              <span>{f.q}</span>
            </h2>
            <div className="sm:pl-10">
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
