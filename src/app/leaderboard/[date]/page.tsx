import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addDays, formatLongDate, setNumber } from "@/lib/date";
import { getDayLeaderboard, isBoardDay } from "@/lib/leaderboard-data";
import { SITE } from "@/lib/site";
import { currentDay } from "@/lib/archive";
import { DailyBoard, ViewerCallout } from "../boards";
import { DayStatsStrip, ScoringNotes } from "../day-stats";

type Params = { date: string };
type Props = { params: Promise<Params> };

// Full HTML (and a real 404 for unknown or future dates) for every day.
export const ensureStatic = "navigation";
export const instant = false;

/** Prerender the last week; older days render on first visit and are then cached. */
export async function generateStaticParams(): Promise<Params[]> {
  const today = await currentDay();
  return Array.from({ length: 7 }, (_, i) => addDays(today, -i))
    .filter((d) => d >= SITE.firstDay)
    .map((date) => ({ date }));
}

function titleDate(day: string) {
  return new Date(day + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  if (!(await isBoardDay(date))) return { title: "Leaderboard not found", robots: { index: false } };
  const pretty = titleDate(date);
  return {
    title: `Chess Puzzle Leaderboard – ${pretty}`,
    description: `Final standings for daily chess puzzle set #${setNumber(date)} on ${pretty}: who solved all six puzzles fastest, with penalties and times.`,
    alternates: { canonical: `/leaderboard/${date}` },
    openGraph: { url: `${SITE.url}/leaderboard/${date}` },
  };
}

export default async function DayLeaderboardPage({ params }: Props) {
  const { date } = await params;
  const data = await getDayLeaderboard(date);
  if (!data) notFound();

  const prev = addDays(date, -1);
  const next = addDays(date, 1);
  const hasPrev = prev >= SITE.firstDay;
  const hasNext = next <= data.today;
  const isToday = date === data.today;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <nav aria-label="Breadcrumb" className="text-sm font-semibold text-muted">
        <Link href="/leaderboard" className="text-ink-2 underline-offset-4 hover:text-accent hover:underline">
          Leaderboard
        </Link>
        <span className="mx-1.5 text-line-2" aria-hidden="true">
          /
        </span>
        <span aria-current="page" className="text-ink">
          {titleDate(date)}
        </span>
      </nav>

      <header className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip tabular bg-sun font-mono font-bold text-[#14152b]">No. {setNumber(date)}</span>
            {isToday && (
              <span className="chip border-edge bg-brand text-brand-ink">
                <span className="size-2 animate-pulse rounded-full bg-white" aria-hidden="true" />
                Live
              </span>
            )}
          </div>
          <h1 className="mt-3 font-display text-[2.3rem] font-black leading-[0.98] tracking-tight text-ink sm:text-[3.25rem]">
            Leaderboard
            <span className="block text-ink-2">{titleDate(date)}</span>
          </h1>
          <p className="mt-3 font-semibold text-muted">{formatLongDate(date)}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <DayLink href={hasPrev ? `/leaderboard/${prev}` : null} label="Previous day" dir="prev" />
          <DayLink href={hasNext ? `/leaderboard/${next}` : null} label="Next day" dir="next" />
        </div>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-12">
        <div className="space-y-5">
          {data.stats && <DayStatsStrip stats={data.stats} />}
          <DailyBoard day={date} initialRows={data.rows} live={isToday} />
          <p className="text-sm text-muted">
            <Link href={`/puzzles/${date}`} className="link">
              Play set #{setNumber(date)}
            </Link>{" "}
            for practice. Replays don&apos;t change the standings.
          </p>
        </div>
        <aside className="space-y-6">
          {isToday && <ViewerCallout />}
          <ScoringNotes />
        </aside>
      </div>
    </div>
  );
}

function DayLink({ href, label, dir }: { href: string | null; label: string; dir: "prev" | "next" }) {
  const icon = (
    <svg viewBox="0 0 12 12" className="size-3.5" aria-hidden="true">
      <path
        d={dir === "prev" ? "M7.5 3 4.5 6l3 3" : "M4.5 3l3 3-3 3"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
  const cls = "btn btn-sm btn-secondary w-10 px-0";
  if (!href) {
    return (
      <span className={`${cls} cursor-not-allowed opacity-40 shadow-[0_2px_0_var(--edge)]`} aria-disabled="true" title={label}>
        {icon}
        <span className="sr-only">{label}</span>
      </span>
    );
  }
  return (
    <Link href={href} className={cls} aria-label={label} title={label}>
      {icon}
    </Link>
  );
}
