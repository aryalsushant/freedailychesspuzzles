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
              <span className="chip tabular bg-sun font-mono font-bold text-[#14152b]">No. {set.number}</span>
              <span className="text-sm font-semibold text-muted">{past ? "Practice replay" : "Today’s live set"}</span>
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
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <h2 id="puzzles-heading" className="font-display text-3xl font-black leading-none tracking-tight text-ink sm:text-4xl">
            The six puzzles
          </h2>
          <Link href={`/leaderboard/${set.day}`} className="link shrink-0 text-sm">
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

      <nav aria-label="More sets" className="mt-14 grid grid-cols-2 items-center gap-4 sm:grid-cols-3">
        <div>
          {hasPrev && (
            <Link href={dayHref(prev)} rel="prev" className="card group block px-4 py-3 transition-transform hover:-translate-y-0.5">
              <span className="label block">Previous</span>
              <span className="font-display font-bold text-ink">
                <span aria-hidden="true">← </span>
                {formatShortDate(prev)}
              </span>
            </Link>
          )}
        </div>
        <div className="order-last col-span-2 text-center sm:order-none sm:col-span-1">
          <Link href={monthHref(month)} className="link text-sm">
            All {monthLabel(month)} sets
          </Link>
        </div>
        <div className="text-right">
          {hasNext && (
            <Link href={dayHref(next)} rel="next" className="card group block px-4 py-3 transition-transform hover:-translate-y-0.5">
              <span className="label block">{next === today ? "Today" : "Next"}</span>
              <span className="font-display font-bold text-ink">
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
  const btn = "btn btn-sm btn-secondary";
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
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
        <Link href="/" className="btn btn-sm btn-primary">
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
        <h2 id="stats-heading" className="font-display text-xl font-extrabold text-ink">
          How everyone did
        </h2>
        <Link href={`/leaderboard/${date}`} className="link text-sm">
          Full leaderboard
        </Link>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {items.map(([k, v], i) => (
          <div key={k} className={`card px-4 py-3.5 ${i === items.length - 1 ? "col-span-2 sm:col-span-1" : ""}`}>
            <dt className="label">{k}</dt>
            <dd className="tabular mt-1 font-mono text-2xl font-bold text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
