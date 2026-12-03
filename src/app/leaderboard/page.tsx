import type { Metadata } from "next";
import { Suspense } from "react";
import { getLeaderboardOverview } from "@/lib/leaderboard-data";
import { LeaderboardTabs, ViewerCallout } from "./boards";
import { ScoringNotes } from "./day-stats";

export const metadata: Metadata = {
  title: "Daily Chess Puzzle Leaderboard",
  description:
    "Today's fastest solvers of the six free daily chess puzzles, plus this week's totals, all-time averages and the longest active streaks. Ranked by puzzles solved, then time.",
  alternates: { canonical: "/leaderboard" },
};

export default function LeaderboardPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="max-w-2xl">
        <h1 className="font-display text-[2rem] font-bold leading-tight text-ink sm:text-[2.5rem]">
          Leaderboard
        </h1>
        <p className="mt-2 text-[1.05rem] leading-relaxed text-ink-2">
          Ranked by puzzles solved, then time. You need an account with a username to appear here.
        </p>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-10">
        <Suspense fallback={<BoardsSkeleton />}>
          <Boards />
        </Suspense>
        <aside className="space-y-5 lg:pt-16">
          <ViewerCallout />
          <ScoringNotes />
        </aside>
      </div>
    </div>
  );
}

/** The boards refresh every minute, so they stream in behind a static shell. */
async function Boards() {
  const data = await getLeaderboardOverview();
  return <LeaderboardTabs {...data} />;
}

function BoardsSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading leaderboard">
      <div className="h-11 w-72 animate-pulse rounded-full border border-line bg-card" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card h-20 animate-pulse" />
        ))}
      </div>
      <div className="card h-80 animate-pulse" />
    </div>
  );
}
