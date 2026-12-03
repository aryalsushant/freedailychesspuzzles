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
          <dd className="tabular mt-1 font-mono text-xl font-bold leading-none text-ink">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ScoringNotes() {
  const s = (ms: number) => `+${ms / 1000}s`;
  const penalties: [string, number, string][] = [
    ["Wrong move", PENALTY.mistake, "var(--lvl-3)"],
    ["Hint", PENALTY.hint, "var(--lvl-4)"],
    ["Revealed solution", PENALTY.reveal, "var(--lvl-5)"],
  ];
  return (
    <section aria-labelledby="scoring" className="card p-5">
      <h2 id="scoring" className="font-display text-xl font-extrabold text-ink">
        How ranking works
      </h2>
      <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-ink-2">
        <li>
          <strong className="text-ink">Most puzzles solved</strong> ranks first, then the{" "}
          <strong className="text-ink">lowest total time</strong>.
        </li>
        <li>Time is the sum of all six puzzles, plus penalties:</li>
      </ol>
      <dl className="mt-3 space-y-2 text-sm">
        {penalties.map(([label, ms, color]) => (
          <div key={label} className="flex items-center justify-between rounded-xl bg-paper-2 px-3 py-2">
            <dt className="font-semibold text-ink-2">{label}</dt>
            <dd
              className="tabular rounded-full border-2 border-edge px-2 font-mono text-xs font-bold leading-5 text-[#14152b]"
              style={{ background: color }}
            >
              {s(ms)}
            </dd>
          </div>
        ))}
      </dl>
      <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted">
        <li>Only your first attempt on the day counts. Replays from the archive are practice.</li>
        <li>Guests appear once they create an account and pick a username.</li>
        <li>
          New puzzles and a fresh board every day at 00:00 UTC.
        </li>
      </ul>
    </section>
  );
}
