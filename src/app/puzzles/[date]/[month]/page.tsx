import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentDay } from "@/lib/archive";
import { formatLongDate } from "@/lib/date";
import {
  type Month,
  archiveMonths,
  compareMonths,
  dayHref,
  monthHref,
  monthLabel,
  monthOf,
  publishedDays,
  shiftMonth,
} from "@/lib/calendar";
import { PUZZLES_PER_DAY, SITE } from "@/lib/site";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { JsonLd, itemListJsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/archive/page-header";
import { MonthCalendar } from "@/components/archive/month-calendar";

// The parent segment is named [date]; here it holds the year.
type Params = { date: string; month: string };

// Full HTML (and a real 404) for every date beats a shared shell for crawlers.
export const ensureStatic = "navigation";
export const instant = false;

export async function generateStaticParams(): Promise<Params[]> {
  const today = await currentDay();
  return archiveMonths(today).map((m) => ({ date: String(m.year), month: String(m.month).padStart(2, "0") }));
}

function parseMonth({ date, month }: Params, today: string): Month | null {
  if (!/^\d{4}$/.test(date) || !/^(0[1-9]|1[0-2])$/.test(month)) return null;
  const m = { year: Number(date), month: Number(month) };
  if (compareMonths(m, monthOf(SITE.firstDay)) < 0 || compareMonths(m, monthOf(today)) > 0) return null;
  return m;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const today = await currentDay();
  const m = parseMonth(await params, today);
  if (!m) return {};
  const label = monthLabel(m);
  const days = publishedDays(m, today);
  return {
    title: `${label} Chess Puzzles – Daily Archive`,
    description: `All ${days.length} free daily chess puzzle sets from ${label}: ${
      days.length * PUZZLES_PER_DAY
    } puzzles from beginner to master, each with solutions, ratings and themes.`,
    alternates: { canonical: monthHref(m) },
    // Not the per-day card from the parent [date] segment.
    openGraph: { images: [{ url: "/opengraph-image", width: 1200, height: 630 }] },
    twitter: { images: ["/opengraph-image"] },
  };
}

export default async function MonthPage({ params }: { params: Promise<Params> }) {
  const today = await currentDay();
  const m = parseMonth(await params, today);
  if (!m) notFound();

  const label = monthLabel(m);
  const days = publishedDays(m, today);
  const newest = [...days].reverse();
  const prev = shiftMonth(m, -1);
  const next = shiftMonth(m, 1);
  const hasPrev = compareMonths(prev, monthOf(SITE.firstDay)) >= 0;
  const hasNext = compareMonths(next, monthOf(today)) <= 0;
  const first = days[0];
  const last = days[days.length - 1];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "Puzzle archive", href: "/puzzles" },
          { name: label, href: monthHref(m) },
        ]}
      />
      <JsonLd
        data={itemListJsonLd(
          `Daily chess puzzles, ${label}`,
          newest.map(([iso, n]) => ({ name: `Set #${n}, ${formatLongDate(iso)}`, href: dayHref(iso) })),
        )}
      />
      <div className="mt-6">
        <PageHeader eyebrow="Monthly archive" title={`${label} chess puzzles`}>
          <p>
            <span className="tabular">{days.length}</span> daily {days.length === 1 ? "set" : "sets"}
            {first && last && (
              <>
                {" "}
                (<span className="tabular">#{first[1]}</span>
                {first !== last && (
                  <>
                    –<span className="tabular">#{last[1]}</span>
                  </>
                )}
                )
              </>
            )}
            , <span className="tabular">{days.length * PUZZLES_PER_DAY}</span> puzzles from beginner to master.
            Pick a day to replay it and read the solutions.
          </p>
        </PageHeader>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_20rem]">
        <MonthCalendar month={m} today={today} linkHeading={false} />

        <section aria-labelledby="days-heading">
          <h2 id="days-heading" className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
            Sets this month
          </h2>
          <ol className="mt-3 divide-y divide-line border-y border-line">
            {newest.map(([iso, n]) => (
              <li key={iso}>
                <Link href={dayHref(iso)} className="group flex items-baseline gap-3 py-2.5 text-sm">
                  <span className="tabular w-12 shrink-0 text-muted">#{n}</span>
                  <span className="text-ink-2 group-hover:text-ink">{formatLongDate(iso)}</span>
                  {iso === today && (
                    <span className="ml-auto text-xs font-semibold uppercase tracking-[0.1em] text-accent">Today</span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <nav aria-label="Months" className="mt-14 flex items-center justify-between gap-4 border-t border-line pt-6 text-sm">
        {hasPrev ? (
          <Link href={monthHref(prev)} rel="prev" className="text-ink-2 hover:text-ink">
            <span aria-hidden="true">← </span>
            {monthLabel(prev)}
          </Link>
        ) : (
          <span />
        )}
        {hasNext ? (
          <Link href={monthHref(next)} rel="next" className="text-ink-2 hover:text-ink">
            {monthLabel(next)}
            <span aria-hidden="true"> →</span>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
