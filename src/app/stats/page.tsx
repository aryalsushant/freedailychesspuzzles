import type { Metadata } from "next";
import { StatsView } from "./stats-view";

export const metadata: Metadata = {
  title: "Your stats",
  description: "Your daily chess puzzle streak, streak freezes, solve history and best times.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/stats" },
};

export default function StatsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
      <h1 className="sr-only">Your stats</h1>
      <StatsView />
    </div>
  );
}
