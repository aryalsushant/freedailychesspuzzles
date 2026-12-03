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
        <PageHeader title="Archive">
          <p>
            <span className="tabular font-bold text-ink">{sets.toLocaleString("en-US")}</span> sets and{" "}
            <span className="tabular font-bold text-ink">{(sets * PUZZLES_PER_DAY).toLocaleString("en-US")}</span>{" "}
            puzzles since{" "}
            {formatShortDate(SITE.firstDay)}. Replays don&rsquo;t count for streaks or leaderboards.
          </p>
        </PageHeader>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5">
        <Link href="/" className="panel group flex items-center gap-4 px-5 pb-5 pt-9">
          <span className="plaque plaque-go">Today</span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-2xl leading-tight text-ink">No. {sets}</p>
            <p className="text-sm text-muted">{formatLongDate(today)}</p>
          </div>
          <span className="btn btn-go">Play</span>
        </Link>
        {yesterday >= SITE.firstDay && (
          <Link
            href={dayHref(yesterday)}
            className="panel group flex items-center gap-4 px-5 pb-5 pt-9"
          >
            <span className="plaque">Yesterday</span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-2xl leading-tight text-ink">No. {setNumber(yesterday)}</p>
              <p className="text-sm text-muted">{formatLongDate(yesterday)}</p>
            </div>
            <span className="btn">Solutions</span>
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
          <div className="panel px-4 pb-4 pt-9">
            <h2 id="all-months" className="plaque">
              Months
            </h2>
            {[...byYear.entries()].map(([year, list]) => (
              <div key={year} className="mt-3">
                <h3 className="label px-1">{year}</h3>
                <ul className="mt-2 space-y-2.5">
                  {list.map((m) => (
                    <li key={monthHref(m)}>
                      <Link
                        href={monthHref(m)}
                        className="btn btn-sm w-full justify-between px-3"
                      >
                        <span>{monthLabel(m).split(" ")[0]}</span>
                        <span className="tabular font-sans text-xs font-bold normal-case tracking-normal opacity-70">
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
          <Link href="/themes" className="btn btn-dark w-full">
            Puzzles by theme
          </Link>
        </aside>
      </div>
    </div>
  );
}
