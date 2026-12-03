import "server-only";
import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { SITE } from "./site";
import { addDays, isISODate, todayUTC } from "./date";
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

export interface ThemePuzzle {
  day: string;
  number: number;
  idx: number;
  fen: string;
  setup: string;
  rating: number;
  themes: string[];
}

/**
 * Recent past-day puzzles for a theme hub. Returns null when the RPC is not
 * available, so pages can degrade instead of failing.
 */
export async function listThemePuzzles(
  theme: string | null,
  slot: number | null,
  limit = 24,
): Promise<ThemePuzzle[] | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 3600, expire: 86_400 * 7 });
  const rows = await rpc<ThemePuzzle[]>("list_theme_puzzles", { p_theme: theme, p_slot: slot, p_limit: limit });
  if (rows) return rows;
  return scanRecentDays(theme, slot, limit);
}

/** Fallback when list_theme_puzzles is unavailable: scan recent past days. */
async function scanRecentDays(theme: string | null, slot: number | null, limit: number): Promise<ThemePuzzle[] | null> {
  const today = todayUTC();
  const days = Array.from({ length: 45 }, (_, i) => addDays(today, -1 - i)).filter((d) => d >= SITE.firstDay);
  const pages = await Promise.all(days.map((d) => getDayPage(d)));
  const out: ThemePuzzle[] = [];
  for (const page of pages) {
    if (page.status !== "ok") continue;
    for (const p of page.set.puzzles) {
      if (!p.fen || !p.setup) continue; // today's positions stay hidden
      if (theme && !p.themes.includes(theme)) continue;
      if (slot && p.slot !== slot) continue;
      out.push({
        day: page.set.day,
        number: page.set.number,
        idx: p.idx,
        fen: p.fen,
        setup: p.setup,
        rating: p.rating,
        themes: p.themes,
      });
    }
  }
  return pages.some((p) => p.status === "ok") ? out.slice(0, limit) : null;
}
