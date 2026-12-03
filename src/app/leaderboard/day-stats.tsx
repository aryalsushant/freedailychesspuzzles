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
        <div key={i.label} className="well px-4 py-2.5">
          <dt className="label">{i.label}</dt>
          <dd className="font-display tabular mt-1 text-2xl leading-none text-ink">{i.value}</dd>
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
    <section aria-labelledby="scoring" className="panel px-4 pb-4 pt-10">
      <h2 id="scoring" className="plaque">
        Scoring
      </h2>
      <p className="text-center text-sm text-ink-2">Most solved wins. Ties go to the lowest time.</p>
      <dl className="mt-3 space-y-2 text-sm">
        {penalties.map(([label, ms]) => (
          <div key={label} className="well flex items-center justify-between px-3 py-2">
            <dt className="text-ink-2">{label}</dt>
            <dd className="font-display tabular text-lg text-bad">{s(ms)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-center text-xs text-muted">First attempt only. New board at 00:00 UTC.</p>
    </section>
  );
}
