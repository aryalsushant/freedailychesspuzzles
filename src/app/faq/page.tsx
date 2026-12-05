import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import { JsonLd } from "@/components/json-ld";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Is it free, why six puzzles, where they come from, what the ratings mean, accounts, data and phones.",
  alternates: { canonical: "/faq" },
};

const FAQ: { q: string; a: string[] }[] = [
  {
    q: "Is it free?",
    a: ["Yes, all of it, with no daily limit. There's no paid version."],
  },
  {
    q: "Why six puzzles?",
    a: [
      "Six is enough to go from a one-move warm-up to a hard master line in about ten minutes. Everyone gets the same six, so the times compare. The archive has every older set if you want more.",
    ],
  },
  {
    q: "Where do the puzzles come from?",
    a: [
      "The Lichess puzzle database, which Lichess releases under CC0. Every puzzle is from a real Lichess game and was checked by an engine. We use puzzles lots of players have already tried, and change up the themes from day to day.",
    ],
  },
  {
    q: "What do the ratings mean?",
    a: [
      "They're Lichess puzzle ratings: players rated about 1500 solve a 1500 puzzle about half the time. Beginner is 950 or lower and Master is 2300 and up. A puzzle rating isn't the same as a playing rating.",
    ],
  },
  {
    q: "My move also wins. Why was it wrong?",
    a: [
      "Each puzzle has one line the engine found clearly best, and other moves count as mistakes even when they're good. Mate is the exception: if the line ends in mate, any mating last move is accepted.",
    ],
  },
  {
    q: "I've never played chess. Where do I start?",
    a: [
      "Noob Mode. It's 28 short levels that start from the board and the pieces and end with a full game against the computer. The first two levels need no account. After that a free account keeps your progress, and every new level counts for your streak.",
    ],
  },
  {
    q: "Do I need an account?",
    a: [
      "No. Guests can play every day and progress is kept in the browser. With an account your streak and history follow you to other devices, and you get a username on the leaderboard. Today's result moves over when you sign up.",
    ],
  },
  {
    q: "What do you store about me?",
    a: [
      "Your email if you make an account, your username and country if you set them, and your results. No ads and no tracking cookies. Page views are counted without cookies. The privacy page has the details.",
    ],
  },
  {
    q: "Does it work on a phone?",
    a: ["Yes, in the browser. Tap a piece and then a square, or drag. There's no app."],
  },
  {
    q: "Where are the solutions?",
    a: [
      "On each day's archive page, with a link to the original game. Today's appear as you finish each puzzle, and on the archive page from tomorrow.",
    ],
  },
];

export default function FaqPage() {
  return (
    <ContentPage
      path="/faq"
      crumb="FAQ"
      title="FAQ"
      dek={
        <p>
          Rules are on{" "}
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
      <div className="mt-6 space-y-3">
        {FAQ.map((f, i) => (
          <details key={i} className="group well overflow-hidden" open={i === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <h2 className="!m-0 font-sans !text-base !font-semibold !tracking-normal" style={{ fontFamily: "var(--font-body)" }}>
                {f.q}
              </h2>
              <span
                aria-hidden="true"
                className="font-display grid size-7 shrink-0 place-items-center rounded-full border-2 border-ui bg-card text-ui shadow-[0_2px_0_var(--ui)] transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <div className="px-4 pb-3">
              {f.a.map((p, j) => (
                <p key={j} className="!mt-0">
                  {p}
                </p>
              ))}
            </div>
          </details>
        ))}
      </div>
    </ContentPage>
  );
}
