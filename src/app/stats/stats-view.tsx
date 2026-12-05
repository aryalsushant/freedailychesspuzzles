"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addDays, formatClock, formatShortDate, todayUTC } from "@/lib/date";
import { penaltyMs, penaltyParts, describePenalties, explainPenalties } from "@/lib/scoring";
import { PUZZLES_PER_DAY, SITE, SLOTS } from "@/lib/site";
import { FlameIcon } from "@/components/social/streak-flame";
import { LESSONS, nextLesson } from "@/lib/learn/curriculum";
import type { PeriodRow, Profile } from "@/lib/types";

type HistoryRow = Awaited<ReturnType<typeof api.myHistory>>[number];

const WEEKS = 26;
const MAX_FREEZES = 2;

export function StatsView() {
  const { ready, user, isAnonymous, profile } = useAuth();
  const [history, setHistory] = useState<HistoryRow[] | null>(null);
  const [error, setError] = useState(false);
  const userId = user?.id ?? null;
  const daysPlayed = profile?.daysPlayed;

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    api
      .myHistory(400)
      .then((rows) => {
        if (alive) {
          setHistory(rows ?? []);
          setError(false);
        }
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [userId, daysPlayed]);

  if (!ready || (user && (!profile || (!history && !error)))) return <StatsSkeleton />;
  if (!user || !profile || profile.daysPlayed === 0) return <NoGamesYet />;

  return (
    <div className="space-y-8">
      {isAnonymous && (
        <div className="card flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-relaxed text-ink-2">
            <strong className="text-ink">Guest stats</strong> are kept on this device only.
          </p>
          <Link href="/account" className="btn btn-sm btn-go shrink-0">
            Sign up
          </Link>
        </div>
      )}
      <Overview profile={profile} history={history ?? []} />
      <Rankings ranked={!isAnonymous && Boolean(profile.username)} />
      <Freezes held={profile.freezes} streak={profile.streak} />
      <NoobModeCard userId={user.id} />
      {error ? (
        <p role="alert" className="text-sm text-bad">
          Couldn&apos;t load your history. Refresh to try again.
        </p>
      ) : (
        <>
          <Calendar history={history ?? []} />
          <HistoryList history={history ?? []} />
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function Overview({ profile, history }: { profile: Profile; history: HistoryRow[] }) {
  const derived = useMemo(() => {
    const full = history.filter((h) => h.solved === PUZZLES_PER_DAY);
    const perfect = full.filter((h) => h.mistakes === 0 && h.hints === 0).length;
    const best = full.reduce<number | null>((m, h) => (m == null || h.total_ms < m ? h.total_ms : m), null);
    const avg = full.length ? full.reduce((s, h) => s + h.total_ms, 0) / full.length : null;
    return { perfect, best, avg };
  }, [history]);

  return (
    <section aria-labelledby="overview" className="panel px-4 pb-5 pt-10 sm:px-5">
      <h2 id="overview" className="plaque">
        Your stats
      </h2>
      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Tile label="Current streak">
          <span className="inline-flex items-center gap-2">
            {profile.streak > 0 && <FlameIcon className="size-8" />}
            {profile.streak}
          </span>
        </Tile>
        <Tile label="Best streak">{profile.bestStreak}</Tile>
        <Tile label="Days played">{profile.daysPlayed}</Tile>
        <Tile label="Puzzles solved">{profile.puzzlesSolved}</Tile>
        <Tile label="Perfect days" small>
          {derived.perfect}
        </Tile>
        <Tile label="Best 6/6 time" small>
          {derived.best == null ? "–" : formatClock(derived.best)}
        </Tile>
        <Tile label="Average 6/6 time" small>
          {derived.avg == null ? "–" : formatClock(derived.avg)}
        </Tile>
        <Tile label="Solve rate" small>
          {profile.daysPlayed ? `${Math.round((profile.puzzlesSolved / (profile.daysPlayed * PUZZLES_PER_DAY)) * 100)}%` : "–"}
        </Tile>
      </dl>
    </section>
  );
}

function Tile({ label, children, small }: { label: string; children: React.ReactNode; small?: boolean }) {
  return (
    <div className="well px-4 py-3 sm:px-5">
      <dt className="label">{label}</dt>
      <dd className={`font-display tabular mt-1.5 leading-none text-ink ${small ? "text-2xl" : "text-4xl"}`}>
        {children}
      </dd>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

/** Your place on the This week and All time boards (the RPC always returns your own row). */
function Rankings({ ranked }: { ranked: boolean }) {
  const [rows, setRows] = useState<{ week: PeriodRow | null; all: PeriodRow | null } | null>(null);
  useEffect(() => {
    if (!ranked) return;
    let alive = true;
    Promise.all([api.periodLeaderboard("week", 1), api.periodLeaderboard("all", 1)])
      .then(([w, a]) => {
        if (alive) setRows({ week: w.find((r) => r.is_me) ?? null, all: a.find((r) => r.is_me) ?? null });
      })
      .catch(() => alive && setRows({ week: null, all: null }));
    return () => {
      alive = false;
    };
  }, [ranked]);

  return (
    <section aria-labelledby="rankings" className="panel px-4 pb-5 pt-10 sm:px-5">
      <h2 id="rankings" className="plaque">
        Rankings
      </h2>
      {!ranked ? (
        <p className="text-center text-sm text-ink-2">
          Guests show as Anonymous on the daily board only.{" "}
          <Link href="/account" className="link">
            Sign up
          </Link>{" "}
          to get on every board.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <dl>
              <Tile label="This week">{rows ? (rows.week ? `#${rows.week.rank}` : "–") : "…"}</Tile>
            </dl>
            <p className="mt-1.5 text-xs text-muted">
              {!rows
                ? "\u00a0"
                : rows.week
                  ? `${rows.week.solved} solved over ${rows.week.days} ${rows.week.days === 1 ? "day" : "days"}, ${formatClock(rows.week.total_ms)} total`
                  : "No finished sets this week"}
            </p>
          </div>
          <div>
            <dl>
              <Tile label="All time">{rows ? (rows.all ? `#${rows.all.rank}` : "–") : "…"}</Tile>
            </dl>
            <p className="mt-1.5 text-xs text-muted">
              {!rows
                ? "\u00a0"
                : rows.all
                  ? `${Number(rows.all.avg_solved).toFixed(1)} solved a day, ${formatClock(rows.all.avg_ms)} on average`
                  : "Not ranked yet"}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

function Freezes({ held, streak }: { held: number; streak: number }) {
  const next = 5 - (streak % 5);
  return (
    <section aria-labelledby="freezes" className="panel px-4 pb-5 pt-10 sm:px-6">
      <h2 id="freezes" className="plaque">
        Freezes {held}/{MAX_FREEZES}
      </h2>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex gap-2.5" aria-hidden="true">
          {Array.from({ length: MAX_FREEZES }, (_, i) => (
            <FreezeSlot key={i} filled={i < held} />
          ))}
        </div>
        <div className="text-sm leading-relaxed text-ink-2">
          <p>
            Every 5 days of streak earns one, up to {MAX_FREEZES}. Miss a day and a freeze keeps the streak going.
          </p>
          {held < MAX_FREEZES && (
            <p className="mt-1.5 text-muted">
              Next one in {next} {next === 1 ? "day" : "days"}.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function FreezeSlot({ filled }: { filled: boolean }) {
  return (
    <span
      className={`grid size-14 place-items-center rounded-[12px] ${
        filled
          ? "border-[2.5px] border-ui bg-lvl-2 text-ui shadow-[inset_0_2px_0_rgb(255_255_255/0.45),0_3px_0_var(--ui)]"
          : "well text-line-2"
      }`}
    >
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5" />
        <path d="m9.5 4 2.5 2 2.5-2M9.5 20l2.5-2 2.5 2M4.2 10.4l3.1-.6-1-3M19.8 13.6l-3.1.6 1 3M4.2 13.6l3.1.6-1 3M19.8 10.4l-3.1-.6 1-3" />
      </svg>
    </span>
  );
}

/* -------------------------------------------------------------------------- */

function weekdayMon0(iso: string) {
  return (new Date(iso + "T00:00:00Z").getUTCDay() + 6) % 7;
}

function cellTone(solved: number) {
  if (solved >= 6) return "bg-good";
  if (solved >= 5) return "bg-good/70";
  if (solved >= 3) return "bg-good/45";
  return "bg-good/25";
}

function Calendar({ history }: { history: HistoryRow[] }) {
  const { columns, months, today } = useMemo(() => {
    const today = todayUTC();
    const byDay = new Map(history.map((h) => [h.day, h]));
    const start = addDays(today, -weekdayMon0(today) - (WEEKS - 1) * 7);
    const columns: { iso: string; row?: HistoryRow; inRange: boolean }[][] = [];
    const months: { col: number; label: string }[] = [];
    let lastMonth = "";
    for (let w = 0; w < WEEKS; w++) {
      const col = [];
      for (let d = 0; d < 7; d++) {
        const iso = addDays(start, w * 7 + d);
        col.push({ iso, row: byDay.get(iso), inRange: iso <= today && iso >= SITE.firstDay });
      }
      const month = col[0].iso.slice(0, 7);
      if (month !== lastMonth) {
        months.push({
          col: w,
          label: new Date(col[0].iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
        });
        lastMonth = month;
      }
      columns.push(col);
    }
    return { columns, months, today };
  }, [history]);

  const played = columns.flat().filter((c) => c.row).length;

  return (
    <section aria-labelledby="calendar" className="panel px-4 pb-5 pt-10 sm:px-5">
      <h2 id="calendar" className="plaque">
        Six months
      </h2>
      <p className="-mt-1 mb-3 text-center text-sm text-muted">
        <span className="tabular font-bold text-ink">{played}</span> days played
      </p>
      <div>
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}>
          {months.map((m) => (
            <span
              key={m.col}
              className="truncate text-[0.65rem] text-muted sm:text-xs"
              style={{ gridColumn: `${m.col + 1} / span 3`, gridRow: 1 }}
              aria-hidden="true"
            >
              {m.label}
            </span>
          ))}
          {columns.map((col, w) =>
            col.map((c, d) => {
              const style = { gridColumn: w + 1, gridRow: d + 2 };
              if (!c.inRange) return <span key={c.iso} style={style} className="aspect-square" aria-hidden="true" />;
              const label = c.row
                ? `${formatShortDate(c.iso)}: ${c.row.solved} of 6 solved in ${formatClock(c.row.total_ms)}`
                : `${formatShortDate(c.iso)}: not played`;
              return (
                <Link
                  key={c.iso}
                  href={`/puzzles/${c.iso}`}
                  style={style}
                  title={label}
                  aria-label={label}
                  className={`aspect-square rounded-[4px] hover:scale-125 ${
                    c.row ? cellTone(c.row.solved) : "bg-well"
                  } ${c.iso === today ? "ring-2 ring-ink ring-offset-1 ring-offset-card" : ""}`}
                />
              );
            }),
          )}
        </div>
        <div className="mt-4 flex items-center justify-end gap-1.5 text-xs text-muted" aria-hidden="true">
          <span className="mr-1">Fewer solved</span>
          <span className="size-3 rounded-[3px] bg-well" />
          <span className="size-3 rounded-[3px] bg-good/25" />
          <span className="size-3 rounded-[3px] bg-good/45" />
          <span className="size-3 rounded-[3px] bg-good/70" />
          <span className="size-3 rounded-[3px] bg-good" />
          <span className="ml-1">6/6</span>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

const PAGE = 14;

function HistoryList({ history }: { history: HistoryRow[] }) {
  const [shown, setShown] = useState(PAGE);
  const rows = history.slice(0, shown);
  return (
    <section aria-labelledby="history" className="panel px-4 pb-5 pt-10 sm:px-5">
      <h2 id="history" className="plaque">
        History
      </h2>
      <div className="well overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="label border-b-2 border-ui-inner text-left !text-[0.75rem]">
              <th scope="col" className="px-4 py-3 font-semibold">
                Day
              </th>
              <th scope="col" className="px-2 py-3 font-semibold">
                Result
              </th>
              <th scope="col" className="hidden px-2 py-3 font-medium sm:table-cell">
                Penalties
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Time
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((h) => {
              const p = penaltyParts(h);
              const pen = penaltyMs(p);
              return (
                <tr key={h.day} className="h-14 border-b border-ui-inner last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/puzzles/${h.day}`} className="font-semibold text-ink hover:text-accent">
                      {formatShortDate(h.day)}
                    </Link>
                    <span className="tabular ml-2 text-xs font-bold text-muted">#{h.number}</span>
                  </td>
                  <td className="px-2 py-3">
                    <Pips solved={h.solved} />
                  </td>
                  <td className="hidden px-2 py-3 text-xs text-muted sm:table-cell" title={explainPenalties(p)}>
                    {pen ? `+${formatClock(pen)} (${describePenalties(p)})` : "Clean"}
                  </td>
                  <td className="font-display tabular px-4 py-3 text-right text-lg text-ink">{formatClock(h.total_ms)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {history.length > shown && (
          <button
            type="button"
            onClick={() => setShown((s) => s + PAGE * 2)}
            className="font-display block w-full border-t-2 border-ui-inner py-3 text-base tracking-wide text-ink-2 hover:text-ink"
          >
            Show more
          </button>
        )}
      </div>
    </section>
  );
}

function Pips({ solved }: { solved: number }) {
  return (
    <span className="inline-flex items-center gap-2" aria-label={`${solved} of ${PUZZLES_PER_DAY} solved`}>
      <span className="flex gap-[3px]" aria-hidden="true">
        {Array.from({ length: PUZZLES_PER_DAY }, (_, i) => (
          <span
            key={i}
            className={`h-3.5 w-2 rounded-[3px] ${i < solved ? "border-[1.5px] border-line" : "bg-line-2"}`}
            style={i < solved ? { background: SLOTS[i].color } : undefined}
          />
        ))}
      </span>
      <span className="tabular text-xs font-bold text-ink-2" aria-hidden="true">
        {solved}/{PUZZLES_PER_DAY}
      </span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */

/** Noob Mode progress, for players who have started it. Hidden otherwise. */
function NoobModeCard({ userId }: { userId: string }) {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof api.myLearnProgress>> | null>(null);
  useEffect(() => {
    let alive = true;
    api
      .myLearnProgress()
      .then((r) => alive && setRows(r))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [userId]);
  if (!rows?.length) return null;
  const done = new Set(rows.map((r) => r.lesson));
  const stars = rows.reduce((n, r) => n + r.stars, 0);
  const next = nextLesson(done);
  return (
    <section className="panel px-4 pb-5 pt-10 sm:px-5">
      <h2 className="plaque">Noob Mode</h2>
      <div className="grid grid-cols-2 gap-2.5 text-center">
        <div className="well py-2.5">
          <div className="label">Levels</div>
          <div className="font-display tabular text-2xl text-ink">
            {done.size}/{LESSONS.length}
          </div>
        </div>
        <div className="well py-2.5">
          <div className="label">Stars</div>
          <div className="font-display tabular text-2xl text-ink">
            {stars}/{LESSONS.length * 3}
          </div>
        </div>
      </div>
      <div className="meter mt-4" role="progressbar" aria-label="Noob Mode levels done" aria-valuemin={0} aria-valuemax={LESSONS.length} aria-valuenow={done.size}>
        <div className="meter-fill" style={{ width: `${(done.size / LESSONS.length) * 100}%` }} />
      </div>
      <div className="mt-4 flex justify-center">
        {next ? (
          <Link href={`/learn/${next.id}`} className="btn btn-sm btn-go">
            Next level: {next.title}
          </Link>
        ) : (
          <Link href="/learn/play" className="btn btn-sm btn-go">
            Play the computer
          </Link>
        )}
      </div>
    </section>
  );
}

function NoGamesYet() {
  return (
    <div className="panel mx-auto max-w-md px-6 pb-8 pt-12 text-center">
      <p className="plaque">Your stats</p>
      <p className="font-display text-3xl text-ink">No games yet</p>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-2">Finish a set and your numbers show up here.</p>
      <Link href="/" className="btn btn-go mt-6 w-full">
        Play
      </Link>
      <p className="mt-5 text-sm text-ink-2">
        New to chess?{" "}
        <Link href="/learn" className="link">
          Start with Noob Mode
        </Link>
        .
      </p>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading stats" className="space-y-10">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="well h-28 animate-pulse" />
        ))}
      </div>
      <div className="well h-48 animate-pulse" />
    </div>
  );
}
