import { SITE } from "./site";
import { setNumber } from "./date";

export interface Month {
  year: number;
  /** 1-12 */
  month: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function monthOf(iso: string): Month {
  return { year: Number(iso.slice(0, 4)), month: Number(iso.slice(5, 7)) };
}

export function monthHref({ year, month }: Month): string {
  return `/puzzles/${year}/${pad(month)}`;
}

export function dayHref(iso: string): string {
  return `/puzzles/${iso}`;
}

export function monthLabel({ year, month }: Month): string {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function shiftMonth({ year, month }: Month, n: number): Month {
  const d = new Date(Date.UTC(year, month - 1 + n, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

const ord = (m: Month) => m.year * 12 + m.month;

export function compareMonths(a: Month, b: Month): number {
  return ord(a) - ord(b);
}

/** Months with at least one published set, newest first. */
export function archiveMonths(today: string): Month[] {
  const first = monthOf(SITE.firstDay);
  const out: Month[] = [];
  for (let m = monthOf(today); compareMonths(m, first) >= 0; m = shiftMonth(m, -1)) out.push(m);
  return out;
}

export function daysInMonth({ year, month }: Month): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function isoDay({ year, month }: Month, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Published days in a month (oldest first), as [iso, set number]. */
export function publishedDays(m: Month, today: string): [string, number][] {
  const out: [string, number][] = [];
  for (let d = 1; d <= daysInMonth(m); d++) {
    const iso = isoDay(m, d);
    if (iso >= SITE.firstDay && iso <= today) out.push([iso, setNumber(iso)]);
  }
  return out;
}
