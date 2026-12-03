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
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-2xl">
        <span className="chip">Leaderboard</span>
        <h1 className="mt-3 font-display text-[2.3rem] font-black leading-[0.98] tracking-tight text-ink sm:text-[3.25rem]">
          Fastest solvers, every day
        </h1>
        <p className="mt-4 text-[1.05rem] leading-relaxed text-ink-2">
          Same six puzzles for everyone. Solve the most, in the least time, on your first try.
        </p>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-10">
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
      <div className="h-11 w-72 animate-pulse rounded-full border-2 border-edge bg-card" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card h-20 animate-pulse" />
        ))}
      </div>
      <div className="card h-80 animate-pulse" />
    </div>
  );
}
