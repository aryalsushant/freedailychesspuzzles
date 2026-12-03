import "server-only";
import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { DailySet, DayStats, LeaderboardRow, Period, PeriodRow, StreakRow } from "../types";

/** Anonymous, cookie-less client for public data in server components. */
function anon() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export async function fetchDaily(day?: string): Promise<DailySet | null> {
  "use cache";
  // a past day never changes; today's set flips at 00:00 UTC
  if (day) cacheLife("days");
  else cacheLife("minutes");
  const { data, error } = await anon().rpc("get_daily", day ? { p_day: day } : {});
  if (error) return null;
  return data as DailySet;
}

export async function fetchDayStats(day?: string): Promise<DayStats | null> {
  "use cache";
  cacheLife("minutes");
  const { data, error } = await anon().rpc("get_day_stats", day ? { p_day: day } : {});
  if (error) return null;
  return data as DayStats;
}

export async function fetchLeaderboard(day?: string, limit = 100): Promise<LeaderboardRow[]> {
  "use cache";
  cacheLife("minutes");
  const { data, error } = await anon().rpc("get_leaderboard", { p_day: day ?? null, p_limit: limit });
  if (error) return [];
  return data as LeaderboardRow[];
}

export async function fetchPeriodLeaderboard(period: Period, limit = 100): Promise<PeriodRow[]> {
  "use cache";
  cacheLife("minutes");
  const { data, error } = await anon().rpc("get_period_leaderboard", { p_period: period, p_limit: limit });
  if (error) return [];
  return data as PeriodRow[];
}

export async function fetchStreakLeaderboard(limit = 100): Promise<StreakRow[]> {
  "use cache";
  cacheLife("minutes");
  const { data, error } = await anon().rpc("get_streak_leaderboard", { p_limit: limit });
  if (error) return [];
  return data as StreakRow[];
}
