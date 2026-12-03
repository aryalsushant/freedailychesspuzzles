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
        <span className="chip">Statistics</span>
        <h1 className="mt-3 font-display text-[2.4rem] font-black leading-none tracking-tight text-ink sm:text-[3.25rem]">
          Your stats
        </h1>
      </header>
      <StatsView />
    </div>
  );
}
