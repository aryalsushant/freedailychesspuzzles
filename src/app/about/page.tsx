import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, ContentPage } from "@/components/content-page";

export const metadata: Metadata = {
  title: { absolute: "About | Free Daily Chess Puzzles" },
  description:
    "Six chess puzzles from real games every day, the same for everyone. Free, with no daily limit.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <ContentPage path="/about" crumb="About" title="About">
      <p>
        Six chess puzzles go up here every day at 00:00 UTC, from beginner to master. Everyone plays the same six, and
        the fastest times go on the <Link href="/leaderboard">leaderboard</Link>. Older sets are in the{" "}
        <Link href="/puzzles">archive</Link>, and the rules are on <Link href="/how-to-play">How to play</Link>.
      </p>
      <p>It&apos;s free, with no cap on how many puzzles you play.</p>

      <h2>Puzzles</h2>
      <p>
        They come from the{" "}
        <a href="https://database.lichess.org/#puzzles" rel="noopener">
          Lichess puzzle database
        </a>{" "}
        (CC0), so each one is from a real game and was checked by an engine. We pick puzzles a lot of players have
        already tried, sort them into six levels by rating, and mix up the themes from day to day.
      </p>

      <h2>Learning chess</h2>
      <p>
        <Link href="/learn">Noob Mode</Link> is for people who have never played. It starts from the starting position
        and goes piece by piece, then check, mate, the special moves and a few winning ideas, and ends with a full game
        against the computer.
      </p>

      <h2>Credits</h2>
      <p>
        Pieces: the cburnett set by Colin M. L. Burnett (BSD licence). Fonts: Lilita One, Rubik, Gabarito and Martian
        Mono (SIL Open Font License).
      </p>

      <h2>Privacy</h2>
      <p>
        No ads, no tracking cookies, and accounts are optional. The <Link href="/privacy">privacy policy</Link> has
        the rest.
      </p>

      <h2>Contact</h2>
      <p>
        Wrong puzzle or a bug? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </ContentPage>
  );
}
