import { formatClock } from "@/lib/date";
import { PENALTY } from "@/lib/site";
import type { DayStats } from "@/lib/types";

export function DayStatsStrip({ stats }: { stats: DayStats }) {
  const items = [
    { label: "Finished", value: stats.finishers.toLocaleString("en-US") },
    { label: "Median time", value: stats.medianTotalMs == null ? "–" : formatClock(stats.medianTotalMs) },
    { label: "Fastest 6/6", value: stats.bestTotalMs == null ? "–" : formatClock(stats.bestTotalMs) },
    { label: "Perfect runs", value: stats.perfect.toLocaleString("en-US") },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className="card px-4 py-3">
          <dt className="label">{i.label}</dt>
          <dd className="tabular mt-1 text-xl font-bold leading-none text-ink">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ScoringNotes() {
  const s = (ms: number) => `+${ms / 1000}s`;
  const penalties: [string, number][] = [
    ["Wrong move", PENALTY.mistake],
    ["Hint", PENALTY.hint],
    ["Show solution", PENALTY.reveal],
  ];
  return (
    <section aria-labelledby="scoring" className="card p-5">
      <h2 id="scoring" className="font-display text-xl font-bold text-ink">
        Ranking
      </h2>
      <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-ink-2">
        <li>
          Puzzles solved first, then total time.
        </li>
        <li>Total time is the six puzzle times plus penalties:</li>
      </ol>
      <dl className="mt-3 space-y-2 text-sm">
        {penalties.map(([label, ms]) => (
          <div key={label} className="flex items-center justify-between border-b border-line py-2 last:border-0">
            <dt className="text-ink-2">{label}</dt>
            <dd className="tabular text-ink">
              {s(ms)}
            </dd>
          </div>
        ))}
      </dl>
      <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted">
        <li>Only your first attempt counts. Archive replays are practice.</li>
        <li>New board every day at 00:00 UTC.</li>
      </ul>
    </section>
  );
}
