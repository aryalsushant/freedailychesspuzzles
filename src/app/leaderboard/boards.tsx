"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { countryFlag, countryName, countryOptions } from "@/lib/countries";
import { formatLongDate, setNumber } from "@/lib/date";
import { LeaderboardTable, StreakTable } from "@/components/social/leaderboard-table";
import type { DayStats, LeaderboardRow, StreakRow } from "@/lib/types";
import { DayStatsStrip } from "./day-stats";

/**
 * Server-rendered rows are anonymous (no "is_me"). Once the visitor's session
 * is known, signed-in players refetch so their own row is highlighted.
 * `live` also refreshes every minute while the tab is visible.
 */
function useRows<T>(initial: T[], load: () => Promise<T[]>, live = false) {
  const { ready, user, isAnonymous } = useAuth();
  const [rows, setRows] = useState(initial);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });

  const userId = user?.id ?? null;
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    const refresh = () =>
      loader.current().then(
        (r) => alive && Array.isArray(r) && setRows(r),
        () => {},
      );
    if (userId && !isAnonymous) refresh();
    if (!live) return () => void (alive = false);
    const t = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 60_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [ready, userId, isAnonymous, live]);

  return rows;
}

export function DailyBoard({
  day,
  initialRows,
  live = false,
  empty,
}: {
  day: string;
  initialRows: LeaderboardRow[];
  live?: boolean;
  empty?: React.ReactNode;
}) {
  const rows = useRows(initialRows, () => api.leaderboard(day), live);
  const { profile, isAnonymous } = useAuth();
  const canFollow = !isAnonymous && Boolean(profile?.username);
  // "" is everyone, FOLLOWING is the viewer plus the players they follow,
  // anything else is a country code.
  const [filter, setFilter] = useState("");
  const [filteredRows, setFilteredRows] = useState<LeaderboardRow[] | null>(null);
  // Follow toggles show at once; the server copy catches up on the next fetch.
  const [follows, setFollows] = useState<Record<string, boolean>>({});
  const [followError, setFollowError] = useState<string | null>(null);

  useEffect(() => {
    if (!filter) return;
    let alive = true;
    const load =
      filter === FOLLOWING ? api.leaderboard(day, 100, null, "following") : api.leaderboard(day, 100, filter);
    load.then(
      (r) => alive && setFilteredRows(r),
      () => alive && setFilteredRows([]),
    );
    return () => {
      alive = false;
    };
  }, [filter, day]);

  const toggleFollow = async (row: LeaderboardRow) => {
    const next = !(follows[row.username] ?? row.following);
    setFollowError(null);
    setFollows((f) => ({ ...f, [row.username]: next }));
    try {
      await (next ? api.follow(row.username) : api.unfollow(row.username));
    } catch (e) {
      setFollows((f) => ({ ...f, [row.username]: !next }));
      setFollowError(e instanceof Error ? e.message : "Couldn't update who you follow.");
    }
  };

  const base = filter ? filteredRows : rows;
  const shown = base?.map((r) => (r.username in follows ? { ...r, following: follows[r.username] } : r)) ?? null;
  const country = filter && filter !== FOLLOWING ? filter : "";
  return (
    <div className="space-y-3">
      <BoardFilter
        value={filter}
        mine={profile?.country ?? null}
        canFollow={canFollow}
        onChange={(v) => {
          setFilteredRows(null);
          setFilter(v);
        }}
      />
      {followError && (
        <p role="alert" className="text-sm font-semibold text-bad">
          {followError}
        </p>
      )}
      {shown == null ? (
        <div className="card h-40 animate-pulse" aria-busy="true" />
      ) : (
        <LeaderboardTable
          rows={shown}
          onFollow={canFollow ? toggleFollow : undefined}
          caption={`Leaderboard for ${formatLongDate(day)}${
            filter === FOLLOWING ? ", players you follow" : country ? `, ${countryName(country)}` : ""
          }`}
          empty={
            filter === FOLLOWING ? (
              <>Nobody you follow has finished this set yet. Tap Follow on anyone in the Everyone board to add them here.</>
            ) : country ? (
              <>Nobody from {countryName(country)} has finished this set yet.</>
            ) : (
              empty ?? <>Nobody with an account has finished this set yet.</>
            )
          }
        />
      )}
    </div>
  );
}

const FOLLOWING = "@following";

/** Everyone, the players you follow, your own country in one tap, or any other country. */
function BoardFilter({
  value,
  mine,
  canFollow,
  onChange,
}: {
  value: string;
  mine: string | null;
  canFollow: boolean;
  onChange: (value: string) => void;
}) {
  const options = useMemo(() => countryOptions(), []);
  const pill = (on: boolean) =>
    `inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors ${
      on ? "bg-ink text-paper" : "text-ink-2 hover:bg-paper-2"
    }`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={pill(value === "")} aria-pressed={value === ""} onClick={() => onChange("")}>
        Everyone
      </button>
      {canFollow && (
        <button type="button" className={pill(value === FOLLOWING)} aria-pressed={value === FOLLOWING} onClick={() => onChange(FOLLOWING)}>
          Following
        </button>
      )}
      {mine && (
        <button type="button" className={pill(value === mine)} aria-pressed={value === mine} onClick={() => onChange(mine)}>
          <span aria-hidden="true">{countryFlag(mine)}</span> {countryName(mine)}
        </button>
      )}
      <label className="sr-only" htmlFor="country-filter">
        Country
      </label>
      <select
        id="country-filter"
        value={value && value !== mine && value !== FOLLOWING ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-full border-2 border-edge bg-card px-3 text-sm font-semibold text-ink"
      >
        <option value="">Pick a country…</option>
        {options.map((o) => (
          <option key={o.code} value={o.code}>
            {o.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export function StreakBoard({ initialRows }: { initialRows: StreakRow[] }) {
  const rows = useRows(initialRows, () => api.streakLeaderboard());
  return (
    <StreakTable
      rows={rows}
      caption="Longest active streaks"
      empty="No streaks yet. Finish today's set to start one."
    />
  );
}

/* -------------------------------------------------------------------------- */

type TabId = "today" | "yesterday" | "streaks";

export function LeaderboardTabs(props: {
  today: string;
  yesterday: string;
  todayRows: LeaderboardRow[];
  yesterdayRows: LeaderboardRow[];
  streakRows: StreakRow[];
  todayStats: DayStats | null;
  yesterdayStats: DayStats | null;
}) {
  const [tab, setTab] = useState<TabId>("today");
  const tabs: { id: TabId; label: string }[] = [
    { id: "today", label: "Today" },
    { id: "yesterday", label: "Yesterday" },
    { id: "streaks", label: "Streaks" },
  ];

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    setTab(next.id);
    document.getElementById(`lb-tab-${next.id}`)?.focus();
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label="Leaderboards"
        className="inline-flex gap-1 rounded-full border-2 border-edge bg-card p-1 shadow-[0_3px_0_var(--edge)]"
      >
        {tabs.map((t, i) => {
          const on = t.id === tab;
          return (
            <button
              key={t.id}
              id={`lb-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`lb-panel-${t.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={`rounded-full px-4 py-1.5 text-[0.9rem] font-semibold transition-colors ${
                on ? "bg-ink text-paper" : "text-ink-2 hover:bg-paper-2 hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div
        id={`lb-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`lb-tab-${tab}`}
        tabIndex={0}
        className="pt-6 focus-visible:outline-none"
      >
        {tab === "today" && (
          <DayPanel day={props.today} stats={props.todayStats}>
            <DailyBoard
              day={props.today}
              initialRows={props.todayRows}
              live
              empty={
                <>
                  No one has finished today&apos;s set yet.{" "}
                  <Link href="/" className="link">
                    Be the first
                  </Link>
                  .
                </>
              }
            />
          </DayPanel>
        )}
        {tab === "yesterday" && (
          <DayPanel day={props.yesterday} stats={props.yesterdayStats} permalink>
            <DailyBoard day={props.yesterday} initialRows={props.yesterdayRows} />
          </DayPanel>
        )}
        {tab === "streaks" && (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              Longest active daily streaks. Ties go to the better best streak, then more days played.
            </p>
            <StreakBoard initialRows={props.streakRows} />
          </div>
        )}
      </div>
    </div>
  );
}

function DayPanel({
  day,
  stats,
  permalink,
  children,
}: {
  day: string;
  stats: DayStats | null;
  permalink?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-2">
          <span className="chip tabular bg-sun font-mono font-bold text-[#14152b]">No. {setNumber(day)}</span>
          {formatLongDate(day)}
        </p>
        <div className="flex gap-4 text-sm">
          <Link href={`/puzzles/${day}`} className="link">
            {permalink ? "Play this set" : "View puzzles"}
          </Link>
          {permalink && (
            <Link href={`/leaderboard/${day}`} className="font-semibold text-muted underline-offset-4 hover:text-ink hover:underline">
              Permalink
            </Link>
          )}
        </div>
      </div>
      {stats && <DayStatsStrip stats={stats} />}
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

/** Nudges guests and username-less players toward getting ranked. */
export function ViewerCallout() {
  const { ready, user, isAnonymous, profile } = useAuth();
  if (!ready) return null;
  if (user && !isAnonymous && profile?.username) return null;
  const needsName = user && !isAnonymous && profile && !profile.username;
  return (
    <div className="card overflow-hidden">
      <div className="border-b-2 border-edge bg-lvl-2 px-5 py-3 text-[#14152b]">
        <p className="font-display text-lg font-extrabold leading-snug">
          {needsName ? "Pick a username to get ranked" : "Your time isn't on the board yet"}
        </p>
      </div>
      <div className="p-5">
        <p className="text-sm leading-relaxed text-ink-2">
          {needsName
            ? "You have an account, but players appear on the leaderboard under a username."
            : "Guests play every puzzle, but only accounts are ranked. Create one free and today's run comes with you."}
        </p>
        <Link href="/account" className="btn btn-sm btn-accent mt-4">
          {needsName ? "Choose username" : "Create account"}
        </Link>
      </div>
    </div>
  );
}
