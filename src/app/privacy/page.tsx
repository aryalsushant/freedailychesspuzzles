import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, ContentPage } from "@/components/content-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What Free Daily Chess Puzzles stores, why, and how to have it removed. No ads, no tracking cookies, and only the data the game needs.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <ContentPage
      path="/privacy"
      crumb="Privacy"
      eyebrow="Policies"
      title="Privacy policy"
      updated="December 4, 2026"
    >
      <h2>What we store</h2>
      <h3>When you play as a guest</h3>
      <p>
        The first time you open a puzzle, we create an anonymous session for your browser. It has no name or email
        attached. We use it to record your progress on the day&rsquo;s set: which puzzles you opened, how far you got,
        how many wrong moves and hints you used, your times, and whether you revealed a solution. That keeps your clock
        and results through a page refresh, and lets the server check every move.
      </p>
      <h3>When you create an account</h3>
      <ul>
        <li>Your <strong>email address</strong>, used to sign in and to send sign-in or password reset links.</li>
        <li>
          Your <strong>password</strong>, if you set one. It is stored only as a salted hash by our authentication
          provider; we never see it.
        </li>
        <li>
          Your <strong>username</strong> and, if you choose to add it, your <strong>country</strong>. Both are public
          on the leaderboards.
        </li>
        <li>
          Your <strong>game history</strong>: results for each day you play, your streak, best streak, streak freezes
          and totals.
        </li>
      </ul>
      <h3>In your browser</h3>
      <p>
        We use your browser&rsquo;s local storage for your light or dark theme, your sound setting, progress on
        practice sets from the archive, and the session token that keeps you signed in. We don&rsquo;t set advertising
        or analytics cookies.
      </p>

      <h2>What is public</h2>
      <p>
        If you have an account with a username, your username, country, finishing time, number of puzzles solved and
        current streak appear on the leaderboards. Guests appear on the daily leaderboard as &ldquo;Anonymous&rdquo;, with only their score and time, and never on the weekly, all-time or streak boards. Aggregate statistics, such as
        how many people played a day and the median time, include everyone but never identify anyone.
      </p>

      <h2>What we don&rsquo;t do</h2>
      <ul>
        <li>No advertising, and no ad networks.</li>
        <li>No tracking cookies, and nothing that follows you to other sites.</li>
        <li>We don&rsquo;t sell, rent or share your data with anyone for marketing.</li>
        <li>We don&rsquo;t send newsletters. The only emails you&rsquo;ll get are the ones you ask for, such as sign-in links.</li>
      </ul>

      <h2>Page view counts</h2>
      <p>
        We count page views with{" "}
        <a href="https://vercel.com/docs/analytics/privacy-policy" rel="noopener">
          Vercel Web Analytics
        </a>
        . It records the page, the site that linked to it, your country, and your browser, operating system and device
        type. It sets no cookies and stores nothing in your browser. Visits are grouped with a hash of the request that
        resets every day, so we can&rsquo;t follow you from one day to the next, and we only ever see totals.
      </p>

      <h2>Who processes your data</h2>
      <p>
        Accounts, game data and authentication are handled by{" "}
        <a href="https://supabase.com" rel="noopener">
          Supabase
        </a>
        , our database and authentication provider. The site itself is served by our hosting provider, which
        processes standard request data such as IP addresses in server logs to deliver pages and protect against
        abuse. Fonts and chess pieces are served from our own domain.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Account data and game history are kept for as long as your account exists, so your streak and history stay
        intact. Anonymous guest sessions that are never turned into an account may be deleted after a period of
        inactivity.
      </p>

      <h2>Your choices and rights</h2>
      <p>
        You can change your username and country at any time on your <Link href="/account">account page</Link>. To
        get a copy of your data, or to delete your account and everything linked to it, email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> from the address on your account and we&rsquo;ll do it,
        usually within a few days. Depending on where you live, you may have further rights under laws
        such as the GDPR or CCPA; we&rsquo;ll honour them.
      </p>

      <h2>Children</h2>
      <p>
        Guests can play without giving us any personal information. Accounts are intended
        for people aged 13 and over. If you believe a child under 13 has created an account, contact us and we will
        delete it.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about privacy? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </ContentPage>
  );
}
