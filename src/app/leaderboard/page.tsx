import type { Metadata } from "next";
import { getLeaderboardOverview } from "@/lib/leaderboard-data";
import { LeaderboardTabs, ViewerCallout } from "./boards";
import { ScoringNotes } from "./day-stats";

export const metadata: Metadata = {
  title: "Daily Chess Puzzle Leaderboard",
  description:
    "Today's fastest solvers of the six free daily chess puzzles, plus yesterday's results and the longest active streaks. Ranked by puzzles solved, then total time.",
  alternates: { canonical: "/leaderboard" },
};

export default async function LeaderboardPage() {
  const data = await getLeaderboardOverview();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Leaderboard</p>
        <h1 className="mt-2 font-display text-4xl tracking-[-0.02em] text-ink sm:text-5xl">
          Fastest solvers, <span className="italic text-ink-2">every day</span>
        </h1>
        <p className="mt-4 text-[1.02rem] leading-relaxed text-ink-2">
          Same six puzzles for everyone. Solve the most, in the least time, on your first try.
        </p>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-12">
        <LeaderboardTabs {...data} />
        <aside className="space-y-6 lg:pt-12">
          <ViewerCallout />
          <ScoringNotes />
        </aside>
      </div>
    </div>
  );
}
