import "server-only";
import { cacheLife } from "next/cache";
import { addDays, isISODate, todayUTC } from "./date";
import { SITE } from "./site";
import { fetchDayStats, fetchLeaderboard, fetchStreakLeaderboard } from "./supabase/server";

/** Public boards are refreshed at most once a minute. */
const BOARD_LIFE = { stale: 60, revalidate: 60, expire: 3600 };

export async function getLeaderboardOverview() {
  "use cache";
  cacheLife(BOARD_LIFE);
  const today = todayUTC();
  const yesterday = addDays(today, -1);
  const [todayRows, yesterdayRows, streakRows, todayStats, yesterdayStats] = await Promise.all([
    fetchLeaderboard(today),
    fetchLeaderboard(yesterday),
    fetchStreakLeaderboard(),
    fetchDayStats(today),
    fetchDayStats(yesterday),
  ]);
  return { today, yesterday, todayRows, yesterdayRows, streakRows, todayStats, yesterdayStats };
}

/** Whether a day has a board: a real date between set #1 and today (UTC). */
export async function isBoardDay(day: string) {
  "use cache";
  cacheLife(BOARD_LIFE);
  return isISODate(day) && day >= SITE.firstDay && day <= todayUTC();
}

export async function getDayLeaderboard(day: string) {
  "use cache";
  cacheLife(BOARD_LIFE);
  const today = todayUTC();
  if (!isISODate(day) || day < SITE.firstDay || day > today) return null;
  const [rows, stats] = await Promise.all([fetchLeaderboard(day), fetchDayStats(day)]);
  return { day, today, rows, stats };
}
