"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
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
  return (
    <LeaderboardTable
      rows={rows}
      caption={`Leaderboard for ${formatLongDate(day)}`}
      empty={
        empty ?? (
          <>
            Nobody with an account has finished this set yet.
          </>
        )
      }
    />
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
      <div role="tablist" aria-label="Leaderboards" className="flex gap-6 border-b border-line">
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
              className={`-mb-px border-b-2 pb-3 pt-1 text-[0.95rem] font-semibold transition-colors ${
                on ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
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
                  <Link href="/" className="font-semibold text-accent hover:underline">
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
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm text-ink-2">
          <span className="font-semibold text-ink">Set #{setNumber(day)}</span>
          <span className="mx-2 text-line-2" aria-hidden="true">
            /
          </span>
          {formatLongDate(day)}
        </p>
        <div className="flex gap-4 text-sm">
          <Link href={`/puzzles/${day}`} className="font-medium text-accent hover:underline">
            {permalink ? "Play this set" : "View puzzles"}
          </Link>
          {permalink && (
            <Link href={`/leaderboard/${day}`} className="font-medium text-muted hover:text-ink">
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
    <div className="rounded-xl border border-line bg-card p-5">
      <p className="font-display text-lg leading-snug text-ink">
        {needsName ? "Pick a username to get ranked" : "Your time isn't on the board yet"}
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
        {needsName
          ? "You have an account, but players appear on the leaderboard under a username."
          : "Guests play every puzzle, but only accounts are ranked. Create one free and today's run comes with you."}
      </p>
      <Link
        href="/account"
        className="mt-4 inline-flex h-9 items-center rounded-lg bg-ink px-4 text-sm font-semibold text-paper hover:bg-ink/88"
      >
        {needsName ? "Choose username" : "Create account"}
      </Link>
    </div>
  );
}
