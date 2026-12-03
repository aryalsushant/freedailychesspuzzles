import type { Metadata } from "next";
import Link from "next/link";
import { currentDay } from "@/lib/archive";
import { addDays, formatLongDate, formatShortDate, setNumber } from "@/lib/date";
import { archiveMonths, monthHref, monthLabel, publishedDays, dayHref } from "@/lib/calendar";
import { PUZZLES_PER_DAY, SITE } from "@/lib/site";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageHeader } from "@/components/archive/page-header";
import { MonthCalendar } from "@/components/archive/month-calendar";

export const metadata: Metadata = {
  title: "Chess Puzzle Archive – Every Daily Set",
  description:
    "Browse every free daily chess puzzle set by date. Replay past puzzles from beginner to master level, with solutions, ratings and themes for each one.",
  alternates: { canonical: "/puzzles" },
};

export default async function ArchivePage() {
  const today = await currentDay();
  const months = archiveMonths(today);
  const recent = months.slice(0, 3);
  const sets = setNumber(today);
  const yesterday = addDays(today, -1);
  const byYear = new Map<number, typeof months>();
  for (const m of months) byYear.set(m.year, [...(byYear.get(m.year) ?? []), m]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "Puzzle archive", href: "/puzzles" },
        ]}
      />
      <div className="mt-6">
        <PageHeader eyebrow="Archive" title="Every daily chess puzzle">
          <p>
            <span className="tabular font-mono font-bold text-ink">{sets.toLocaleString("en-US")}</span> sets and{" "}
            <span className="tabular font-mono font-bold text-ink">{(sets * PUZZLES_PER_DAY).toLocaleString("en-US")}</span>{" "}
            puzzles since{" "}
            {formatShortDate(SITE.firstDay)}. Open any day to replay it as practice, then check the solutions
            underneath each puzzle.
          </p>
        </PageHeader>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5">
        <Link href="/" className="card group flex flex-col p-5 transition-transform hover:-translate-y-0.5 sm:p-6">
          <div className="flex items-center gap-2">
            <span className="chip tabular bg-sun font-mono font-bold text-[#14152b]">No. {sets}</span>
            <span className="text-sm font-semibold text-muted">Today</span>
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold leading-tight text-ink">{formatLongDate(today)}</p>
          <p className="mt-1.5 text-sm text-ink-2">Counts for your streak and the leaderboard.</p>
          <span className="btn btn-sm btn-primary mt-4 self-start">Play today&rsquo;s set</span>
        </Link>
        {yesterday >= SITE.firstDay && (
          <Link
            href={dayHref(yesterday)}
            className="card group flex flex-col p-5 transition-transform hover:-translate-y-0.5 sm:p-6"
          >
            <div className="flex items-center gap-2">
              <span className="chip tabular bg-sun font-mono font-bold text-[#14152b]">No. {setNumber(yesterday)}</span>
              <span className="text-sm font-semibold text-muted">Yesterday</span>
            </div>
            <p className="mt-3 font-display text-2xl font-extrabold leading-tight text-ink">{formatLongDate(yesterday)}</p>
            <p className="mt-1.5 text-sm text-ink-2">Solutions are up. Replay it and check your lines.</p>
            <span className="btn btn-sm btn-secondary mt-4 self-start">See how you did</span>
          </Link>
        )}
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_16rem] lg:gap-10">
        <div className="space-y-8">
          {recent.map((m) => (
            <MonthCalendar key={monthHref(m)} month={m} today={today} />
          ))}
        </div>

        <aside aria-labelledby="all-months" className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-4">
            <h2 id="all-months" className="px-1 font-display text-xl font-extrabold text-ink">
              All months
            </h2>
            {[...byYear.entries()].map(([year, list]) => (
              <div key={year} className="mt-3">
                <h3 className="label px-1">{year}</h3>
                <ul className="mt-1.5 space-y-1">
                  {list.map((m) => (
                    <li key={monthHref(m)}>
                      <Link
                        href={monthHref(m)}
                        className="flex items-center justify-between rounded-xl px-2.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-paper-2"
                      >
                        <span>{monthLabel(m).split(" ")[0]}</span>
                        <span className="tabular rounded-full bg-paper-2 px-2 py-0.5 font-mono text-xs font-bold text-ink-2">
                          {publishedDays(m, today).length}
                          <span className="sr-only"> sets</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Link href="/themes" className="card group block bg-lvl-2 p-4 text-[#14152b] transition-transform hover:-translate-y-0.5">
            <span className="text-sm font-bold opacity-80">Looking for a motif?</span>
            <span className="mt-0.5 block font-display text-lg font-extrabold leading-tight">
              Browse puzzles by theme <span aria-hidden="true">→</span>
            </span>
          </Link>
        </aside>
      </div>
    </div>
  );
}
