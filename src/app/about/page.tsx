import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, ContentPage } from "@/components/content-page";

export const metadata: Metadata = {
  title: { absolute: "About | Free Daily Chess Puzzles" },
  description:
    "Free Daily Chess Puzzles posts six chess puzzles from real games every day, the same for everyone, with no limits and no paid version.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <ContentPage path="/about" crumb="About" title="About">
      <p>
        Free Daily Chess Puzzles posts six chess puzzles every day at 00:00 UTC, from beginner to master. Everyone gets
        the same set, so you can compare times on the <Link href="/leaderboard">leaderboard</Link>. Past sets stay in
        the <Link href="/puzzles">archive</Link>. Rules are on the <Link href="/how-to-play">How to play</Link> page.
      </p>
      <p>
        Many chess sites limit how many puzzles a free account can play each day. This site has no limits and no paid
        version.
      </p>

      <h2>Puzzles</h2>
      <p>
        All puzzles come from the{" "}
        <a href="https://database.lichess.org/#puzzles" rel="noopener">
          Lichess puzzle database
        </a>{" "}
        (CC0). Each is taken from a real game and checked with an engine. We use puzzles that many players have already
        tried, sort them into six difficulty levels by rating, and vary the themes from day to day.
      </p>

      <h2>Credits</h2>
      <p>
        Pieces: cburnett set by Colin M. L. Burnett (BSD licence). Fonts: Libre Franklin, Zilla Slab, Gabarito and
        Martian Mono (SIL Open Font License).
      </p>

      <h2>Privacy</h2>
      <p>
        No ads and no third-party tracking. Accounts are optional. See the <Link href="/privacy">privacy policy</Link>.
      </p>

      <h2>Contact</h2>
      <p>
        Found a wrong puzzle or a bug? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </ContentPage>
  );
}
