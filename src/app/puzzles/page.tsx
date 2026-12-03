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
            <span className="tabular">{sets.toLocaleString("en-US")}</span> sets and{" "}
            <span className="tabular">{(sets * PUZZLES_PER_DAY).toLocaleString("en-US")}</span> puzzles since{" "}
            {formatShortDate(SITE.firstDay)}. Open any day to replay it as practice, then check the solutions
            underneath each puzzle.
          </p>
        </PageHeader>
      </div>

      <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2">
        <Link href="/" className="group bg-card p-5 transition-colors hover:bg-paper-2 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Today · #{sets}</p>
          <p className="mt-1.5 font-display text-xl text-ink">{formatLongDate(today)}</p>
          <p className="mt-2 text-sm text-ink-2">
            Counts for your streak and the leaderboard.{" "}
            <span className="font-medium text-accent group-hover:underline">Play today&rsquo;s set</span>
          </p>
        </Link>
        {yesterday >= SITE.firstDay && (
          <Link href={dayHref(yesterday)} className="group bg-card p-5 transition-colors hover:bg-paper-2 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              Yesterday · #{setNumber(yesterday)}
            </p>
            <p className="mt-1.5 font-display text-xl text-ink">{formatLongDate(yesterday)}</p>
            <p className="mt-2 text-sm text-ink-2">
              Solutions are up.{" "}
              <span className="font-medium text-accent group-hover:underline">See how you did</span>
            </p>
          </Link>
        )}
      </div>

      <div className="mt-14 grid gap-14 lg:grid-cols-[1fr_15rem]">
        <div className="space-y-12">
          {recent.map((m) => (
            <MonthCalendar key={monthHref(m)} month={m} today={today} />
          ))}
        </div>

        <aside aria-labelledby="all-months" className="lg:sticky lg:top-24 lg:self-start">
          <h2 id="all-months" className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
            All months
          </h2>
          {[...byYear.entries()].map(([year, list]) => (
            <div key={year} className="mt-4">
              <h3 className="font-display text-lg text-ink">{year}</h3>
              <ul className="mt-1 divide-y divide-line border-y border-line">
                {list.map((m) => (
                  <li key={monthHref(m)}>
                    <Link
                      href={monthHref(m)}
                      className="flex items-baseline justify-between py-2 text-sm text-ink-2 hover:text-ink"
                    >
                      <span>{monthLabel(m).split(" ")[0]}</span>
                      <span className="tabular text-xs text-muted">{publishedDays(m, today).length} sets</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="mt-8 text-sm text-ink-2">
            Looking for a motif?{" "}
            <Link href="/themes" className="text-accent underline underline-offset-4">
              Browse puzzles by theme
            </Link>
            .
          </p>
        </aside>
      </div>
    </div>
  );
}
