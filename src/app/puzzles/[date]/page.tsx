import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { currentDay, getDayPage } from "@/lib/archive";
import { addDays, formatClock, formatLongDate, formatShortDate } from "@/lib/date";
import { dayHref, monthHref, monthLabel, monthOf } from "@/lib/calendar";
import { displayThemes, themeLabel } from "@/lib/theme-hubs";
import { SITE } from "@/lib/site";
import type { DailySet, DayStats } from "@/lib/types";
import { DailyPlayer } from "@/components/player/daily-player";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { PageHeader } from "@/components/archive/page-header";
import { PuzzleCard } from "@/components/archive/puzzle-card";

type Params = { date: string };

// Full HTML (and a real 404) for every date beats a shared shell for crawlers.
export const ensureStatic = "navigation";
export const instant = false;

/** Prerender the last 30 days; older days render on first visit and are then cached. */
export async function generateStaticParams(): Promise<Params[]> {
  const today = await currentDay();
  return Array.from({ length: 30 }, (_, i) => addDays(today, -i))
    .filter((d) => d >= SITE.firstDay)
    .map((date) => ({ date }));
}

function topThemes(set: DailySet, n = 3): string[] {
  const count = new Map<string, number>();
  for (const p of set.puzzles) for (const t of displayThemes(p.themes)) count.set(t, (count.get(t) ?? 0) + 1);
  const phase = (t: string) => (["endgame", "middlegame", "opening"].includes(t) ? 1 : 0);
  return [...count.entries()]
    .sort((a, b) => phase(a[0]) - phase(b[0]) || b[1] - a[1])
    .slice(0, n)
    .map(([t]) => themeLabel(t).toLowerCase());
}

function ratingRange(set: DailySet): [number, number] {
  const r = set.puzzles.map((p) => p.rating);
  return [Math.min(...r), Math.max(...r)];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { date } = await params;
  const page = await getDayPage(date);
  if (page.status !== "ok") return { title: "Puzzle set not found", robots: { index: false } };
  const { set } = page;
  const long = formatLongDate(set.day).replace(/^\w+, /, "");
  const [lo, hi] = ratingRange(set);
  const title = `Daily Chess Puzzles – ${long} (#${set.number})`;
  const description = set.isToday
    ? `Today's six free chess puzzles (#${set.number}), from beginner to master, rated ${lo} to ${hi}. Same puzzles for everyone: solve them fast to climb the daily leaderboard.`
    : `Six free chess puzzles from ${long} (#${set.number}): ${topThemes(set).join(", ")} and more, rated ${lo} to ${hi}. Replay them as practice and check the full solutions.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: dayHref(set.day) },
    openGraph: { title, description, url: dayHref(set.day), type: "article" },
    twitter: { title, description },
  };
}

export default async function DayPage({ params }: { params: Promise<Params> }) {
  const { date } = await params;
  const page = await getDayPage(date);
  if (page.status !== "ok") notFound();
  const { set, stats, today } = page;
  const month = monthOf(set.day);
  const prev = addDays(set.day, -1);
  const next = addDays(set.day, 1);
  const hasPrev = prev >= SITE.firstDay;
  const hasNext = next <= today;
  const past = !set.isToday;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Breadcrumbs
        items={[
          { name: "Home", href: "/" },
          { name: "Puzzle archive", href: "/puzzles" },
          { name: monthLabel(month), href: monthHref(month) },
          { name: formatShortDate(set.day), href: dayHref(set.day) },
        ]}
      />

      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <PageHeader
          eyebrow={
            <>
              Set #{set.number} · {past ? "Practice" : "Today"}
            </>
          }
          title={`Chess Puzzles for ${formatLongDate(set.day)}`}
        >
          <p>
            {past ? (
              <>
                Six puzzles from beginner to master. Replay them below for practice (archive runs don&rsquo;t
                touch your streak), then open each solution to check your lines.
              </>
            ) : (
              <>
                Today&rsquo;s six puzzles, from beginner to master. This run counts for your streak and the
                leaderboard; solutions unlock at 00:00 UTC.
              </>
            )}
          </p>
        </PageHeader>
        <DayNav date={set.day} prev={hasPrev ? prev : null} next={hasNext ? next : null} today={today} />
      </div>

      <section aria-label="Play this set" className="mt-10">
        <DailyPlayer set={set} />
      </section>

      {stats && stats.players > 0 && <DayStatsStrip stats={stats} date={set.day} />}

      <section aria-labelledby="puzzles-heading" className="mt-16">
        <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
          <h2 id="puzzles-heading" className="font-display text-2xl text-ink sm:text-3xl">
            The six puzzles
          </h2>
          <Link
            href={`/leaderboard/${set.day}`}
            className="shrink-0 text-sm text-accent underline-offset-4 hover:underline"
          >
            Leaderboard for this day
          </Link>
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {set.puzzles.map((p) => (
            <PuzzleCard
              key={p.idx}
              puzzle={p}
              revealDetails={past}
              stat={stats?.puzzles.find((s) => s.idx === p.idx)}
            />
          ))}
        </div>
      </section>

      <nav
        aria-label="More sets"
        className="mt-14 grid grid-cols-2 gap-4 border-t border-line pt-6 text-sm sm:grid-cols-3"
      >
        <div>
          {hasPrev && (
            <Link href={dayHref(prev)} rel="prev" className="group block">
              <span className="block text-xs uppercase tracking-[0.12em] text-muted">Previous</span>
              <span className="text-ink-2 group-hover:text-ink">
                <span aria-hidden="true">← </span>
                {formatShortDate(prev)}
              </span>
            </Link>
          )}
        </div>
        <div className="order-last col-span-2 text-center sm:order-none sm:col-span-1">
          <Link href={monthHref(month)} className="text-ink-2 underline-offset-4 hover:text-ink hover:underline">
            All {monthLabel(month)} sets
          </Link>
        </div>
        <div className="text-right">
          {hasNext && (
            <Link href={dayHref(next)} rel="next" className="group block">
              <span className="block text-xs uppercase tracking-[0.12em] text-muted">
                {next === today ? "Today" : "Next"}
              </span>
              <span className="text-ink-2 group-hover:text-ink">
                {formatShortDate(next)}
                <span aria-hidden="true"> →</span>
              </span>
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}

function DayNav({
  date,
  prev,
  next,
  today,
}: {
  date: string;
  prev: string | null;
  next: string | null;
  today: string;
}) {
  const btn =
    "inline-flex h-9 items-center rounded-md border border-line bg-card px-3 text-sm text-ink-2 transition-colors hover:border-ink-2 hover:text-ink";
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      {prev ? (
        <Link href={dayHref(prev)} className={btn} aria-label={`Previous set, ${formatLongDate(prev)}`}>
          ← Prev
        </Link>
      ) : null}
      {next ? (
        <Link href={dayHref(next)} className={btn} aria-label={`Next set, ${formatLongDate(next)}`}>
          Next →
        </Link>
      ) : null}
      {date !== today && (
        <Link
          href="/"
          className="inline-flex h-9 items-center rounded-md bg-ink px-3.5 text-sm font-medium text-paper transition-opacity hover:opacity-90"
        >
          Play today&rsquo;s set
        </Link>
      )}
    </div>
  );
}

function DayStatsStrip({ stats, date }: { stats: DayStats; date: string }) {
  const items: [string, string][] = [
    ["Players", stats.players.toLocaleString("en-US")],
    ["Finished", stats.finishers.toLocaleString("en-US")],
    ["Median time", formatClock(stats.medianTotalMs)],
    ["Best 6/6", formatClock(stats.bestTotalMs)],
    ["Perfect runs", stats.perfect.toLocaleString("en-US")],
  ];
  return (
    <section aria-labelledby="stats-heading" className="mt-12">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="stats-heading" className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
          How everyone did
        </h2>
        <Link href={`/leaderboard/${date}`} className="text-sm text-accent underline-offset-4 hover:underline">
          Full leaderboard
        </Link>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-5">
        {items.map(([k, v]) => (
          <div key={k} className="bg-card px-4 py-3.5">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="tabular mt-1 font-display text-2xl text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
