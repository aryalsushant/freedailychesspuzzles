import "server-only";
import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { SITE } from "./site";
import { isISODate, todayUTC } from "./date";
import type { DailySet, DayStats } from "./types";

// Cached, public reads for the archive, theme hubs, sitemap and images.
// Everything that depends on "today" lives inside a cache scope so pages can
// be prerendered and refreshed in the background.

function anon() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T | null> {
  try {
    const { data, error } = await anon().rpc(fn, args);
    if (error) return null;
    return data as T;
  } catch {
    return null;
  }
}

/** Today's date (UTC), refreshed every few minutes. */
export async function currentDay(): Promise<string> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  return todayUTC();
}

export type DayPage =
  | { status: "ok"; today: string; set: DailySet; stats: DayStats | null }
  | { status: "missing"; today: string };

/** Everything the date page needs. Future, invalid or unknown days are "missing". */
export async function getDayPage(day: string): Promise<DayPage> {
  "use cache";
  const today = todayUTC();
  if (!isISODate(day) || day < SITE.firstDay || day > today) {
    cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
    return { status: "missing", today };
  }
  const [set, stats] = await Promise.all([
    rpc<DailySet>("get_daily", { p_day: day }),
    rpc<DayStats>("get_day_stats", { p_day: day }),
  ]);
  if (!set) {
    cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
    return { status: "missing", today };
  }
  if (set.isToday) {
    // Stats move all day; solutions unlock at midnight.
    cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  } else {
    cacheLife({ stale: 300, revalidate: 3600, expire: 86_400 * 7 });
  }
  return { status: "ok", today, set, stats };
}
