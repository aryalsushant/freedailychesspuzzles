import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, ContentPage } from "@/components/content-page";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The plain-language terms for using Free Daily Chess Puzzles: fair play, usernames, content licences and our responsibilities.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <ContentPage
      path="/terms"
      crumb="Terms"
      eyebrow="Policies"
      title="Terms of use"
      updated="December 3, 2026"
      dek={<p>Short and in plain language. By using the site you agree to these terms.</p>}
    >
      <h2>The service</h2>
      <p>
        Free Daily Chess Puzzles gives you six chess puzzles a day, an archive of past sets, optional accounts, streaks
        and leaderboards, all free of charge. We may add, change or retire features over time, and we&rsquo;ll try to
        give notice of anything that affects your account or history.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You can play without an account. If you create one, keep your sign-in details to yourself.</li>
        <li>One account per person. Accounts are intended for people aged 13 and over.</li>
        <li>
          Pick a username that isn&rsquo;t offensive, misleading or impersonating someone else. We may rename or
          remove usernames that break this rule.
        </li>
        <li>
          You can stop using the site at any time and ask us to delete your account, as described in the{" "}
          <Link href="/privacy">privacy policy</Link>.
        </li>
      </ul>

      <h2>Fair play</h2>
      <p>
        The leaderboard only means something if everyone solves the puzzles themselves. While solving today&rsquo;s
        set, please don&rsquo;t use chess engines, analysis boards, other people or any tool that finds moves for you,
        and don&rsquo;t try to get around the clock, the move checks or other limits of the game.
      </p>
      <p>
        We may remove results, hide accounts from leaderboards or close accounts that we reasonably believe are
        cheating or abusing the service. Practice in the archive is yours to use however you like.
      </p>

      <h2>Acceptable use</h2>
      <p>
        Don&rsquo;t attack, overload or scrape the service in ways that degrade it for others, and don&rsquo;t use it
        for anything unlawful. Reasonable personal use, such as sharing your results or linking to a puzzle, is very
        welcome.
      </p>

      <h2>Content and licences</h2>
      <ul>
        <li>
          Puzzles come from the{" "}
          <a href="https://database.lichess.org/#puzzles" rel="noopener">
            Lichess puzzle database
          </a>{" "}
          and are in the public domain (CC0).
        </li>
        <li>Chess piece images are the cburnett set by Colin M. L. Burnett, used under the BSD licence.</li>
        <li>
          The site&rsquo;s design, text and code belong to Free Daily Chess Puzzles. Please don&rsquo;t copy them
          wholesale.
        </li>
      </ul>

      <h2>No warranty</h2>
      <p>
        We work hard to keep the site running and the puzzles correct, but the service is provided &ldquo;as
        is&rdquo;, without warranties of any kind. There may be downtime, bugs or puzzles we later fix. To the extent
        the law allows, we aren&rsquo;t liable for indirect or consequential losses arising from your use of the site,
        and our total liability is limited to the amount you paid us, which is zero.
      </p>

      <h2>Changes</h2>
      <p>
        If we change these terms, we&rsquo;ll update this page and the date above. Continuing to use the site after a
        change means you accept the new terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </ContentPage>
  );
}
