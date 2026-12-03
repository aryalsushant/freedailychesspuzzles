import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, ContentPage } from "@/components/content-page";

export const metadata: Metadata = {
  title: { absolute: "About | Free Daily Chess Puzzles" },
  description:
    "Free Daily Chess Puzzles is a free daily practice habit: six puzzles from real games every day, the same for everyone, with no limits and no paywall.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <ContentPage
      path="/about"
      crumb="About"
      eyebrow="About"
      title="A small daily chess habit, free for everyone"
      dek={<p>Six puzzles a day, the same for everyone, with no limits and no paywall.</p>}
    >
      <h2>Why this exists</h2>
      <p>
        Puzzles are the most reliable way to get better at chess. Solving a few positions every day trains the
        pattern recognition that wins games: spotting the fork, seeing the back-rank weakness, finding the quiet move
        that holds the endgame.
      </p>
      <p>
        Yet on some of the biggest chess sites, daily puzzle practice is rationed. Free accounts get a handful of
        rated puzzles a day before hitting an upgrade screen. We think a daily practice habit shouldn&rsquo;t need a
        subscription.
      </p>

      <h2>How it works</h2>
      <p>
        Every day at 00:00 UTC a new set of six puzzles goes live, rising from a beginner warm-up to a master-level
        finish. Everyone plays the same six, like a daily word game, so there&rsquo;s a shared puzzle to talk about and
        a <Link href="/leaderboard">leaderboard</Link> to climb. Keep a streak going, earn freezes for the days you
        can&rsquo;t play, and replay anything you missed in the <Link href="/puzzles">archive</Link>.
      </p>
      <p>
        The full rules are on the <Link href="/how-to-play">how to play</Link> page.
      </p>

      <h2>Where the puzzles come from</h2>
      <p>
        Every puzzle comes from the{" "}
        <a href="https://database.lichess.org/#puzzles" rel="noopener">
          Lichess puzzle database
        </a>
        , which Lichess generously releases into the public domain (CC0). Each one was taken from a real game and
        verified with an engine. We choose well-tested puzzles with plenty of plays and good ratings from solvers,
        sort them into six difficulty bands, and schedule each day&rsquo;s set so the themes vary.
      </p>
      <p>
        Chess pieces are the cburnett set by Colin M. L. Burnett, used under the BSD licence. Typography uses Gabarito,
        Schibsted Grotesk and Martian Mono, all under the SIL Open Font License.
      </p>

      <h2>Our promises</h2>
      <ul>
        <li>The daily set and the whole archive stay free, with no limits.</li>
        <li>No ads and no third-party tracking.</li>
        <li>Today&rsquo;s solutions are checked on our server, so the leaderboard stays fair.</li>
        <li>Accounts are optional. Guests can play every day.</li>
      </ul>

      <h2>Get in touch</h2>
      <p>
        Found a puzzle that seems wrong, or have an idea? Email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. It&rsquo;s worth checking the{" "}
        <Link href="/faq">FAQ</Link> first, as the answer may already be there.
      </p>
    </ContentPage>
  );
}
