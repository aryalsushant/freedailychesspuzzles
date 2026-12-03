import type { Metadata } from "next";
import { StatsView } from "./stats-view";

export const metadata: Metadata = {
  title: "Your Stats",
  description: "Your daily chess puzzle streak, streak freezes, solve history and best times.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/stats" },
};

export default function StatsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="mb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Statistics</p>
        <h1 className="mt-2 font-display text-4xl tracking-[-0.02em] text-ink sm:text-5xl">Your stats</h1>
      </header>
      <StatsView />
    </div>
  );
}
