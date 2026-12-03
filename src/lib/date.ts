import { SITE } from "./site";

/** Today's date in UTC as YYYY-MM-DD. New sets go live at 00:00 UTC. */
export function todayUTC(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function isISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86_400_000);
}

/** The Saturday that starts the leaderboard week containing `iso` (weeks run Saturday to Friday, UTC). */
export function weekStart(iso: string): string {
  const dow = new Date(iso + "T00:00:00Z").getUTCDay(); // Sunday 0 ... Saturday 6
  return addDays(iso, -((dow + 1) % 7));
}

/** Set number for a day: #1 is SITE.firstDay. */
export function setNumber(iso: string): number {
  return daysBetween(SITE.firstDay, iso) + 1;
}

// One formatter per style, built on first use: constructing an
// Intl.DateTimeFormat is far slower than calling format() on one.
const formatters = new Map<string, Intl.DateTimeFormat>();
export function utcFormatter(key: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });
    formatters.set(key, f);
  }
  return f;
}

export function formatLongDate(iso: string): string {
  return utcFormatter("long", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(
    new Date(iso + "T00:00:00Z"),
  );
}

export function formatShortDate(iso: string): string {
  return utcFormatter("short", { month: "short", day: "numeric", year: "numeric" }).format(new Date(iso + "T00:00:00Z"));
}

export function msUntilNextSet(now = Date.now()): number {
  const d = new Date(now);
  const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
  return next - now;
}

/** 83_400 -> "1:23", 3_723_000 -> "1:02:03" */
export function formatClock(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return "–:––";
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}
