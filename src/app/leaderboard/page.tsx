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
        <span className="chip">Leaderboard</span>
        <h1 className="mt-3 font-display text-[2.3rem] font-black leading-[0.98] tracking-tight text-ink sm:text-[3.25rem]">
          Fastest solvers, every day
        </h1>
        <p className="mt-4 text-[1.05rem] leading-relaxed text-ink-2">
          Same six puzzles for everyone. Solve the most, in the least time, on your first try.
        </p>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-10">
        <LeaderboardTabs {...data} />
        <aside className="space-y-5 lg:pt-16">
          <ViewerCallout />
          <ScoringNotes />
        </aside>
      </div>
    </div>
  );
}
