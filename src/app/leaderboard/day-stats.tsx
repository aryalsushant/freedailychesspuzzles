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
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className="bg-card px-4 py-3">
          <dt className="text-[0.7rem] uppercase tracking-[0.12em] text-muted">{i.label}</dt>
          <dd className="mt-1 font-display text-xl leading-none text-ink tabular">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ScoringNotes() {
  const s = (ms: number) => `+${ms / 1000}s`;
  return (
    <section aria-labelledby="scoring" className="rounded-xl border border-line p-5">
      <h2 id="scoring" className="font-display text-lg text-ink">
        How ranking works
      </h2>
      <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-ink-2">
        <li>
          <strong className="text-ink">Most puzzles solved</strong> ranks first, then the{" "}
          <strong className="text-ink">lowest total time</strong>.
        </li>
        <li>Time is the sum of all six puzzles, plus penalties:</li>
      </ol>
      <dl className="mt-3 divide-y divide-line border-y border-line text-sm">
        <div className="flex justify-between py-2">
          <dt className="text-ink-2">Wrong move</dt>
          <dd className="font-semibold text-ink tabular">{s(PENALTY.mistake)}</dd>
        </div>
        <div className="flex justify-between py-2">
          <dt className="text-ink-2">Hint</dt>
          <dd className="font-semibold text-ink tabular">{s(PENALTY.hint)}</dd>
        </div>
        <div className="flex justify-between py-2">
          <dt className="text-ink-2">Revealed solution</dt>
          <dd className="font-semibold text-ink tabular">{s(PENALTY.reveal)}</dd>
        </div>
      </dl>
      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
        <li>Only your first attempt on the day counts. Replays from the archive are practice.</li>
        <li>Guests appear once they create an account and pick a username.</li>
        <li>New puzzles and a fresh board every day at 00:00 UTC.</li>
      </ul>
    </section>
  );
}
