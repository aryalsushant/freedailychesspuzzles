import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { SITE } from "@/lib/site";
import { addDays, todayUTC } from "@/lib/date";
import { archiveMonths, daysInMonth, isoDay, monthHref } from "@/lib/calendar";
import { THEME_HUBS } from "@/lib/theme-hubs";
import { LESSONS } from "@/lib/learn/curriculum";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  const today = todayUTC();
  const url = (path: string) => `${SITE.url}${path === "/" ? "" : path}`;
  const at = (iso: string) => new Date(iso + "T00:00:00Z");

  const entries: MetadataRoute.Sitemap = [
    { url: url("/"), lastModified: at(today), changeFrequency: "daily", priority: 1 },
    { url: url("/puzzles"), lastModified: at(today), changeFrequency: "daily", priority: 0.9 },
    { url: url("/leaderboard"), lastModified: at(today), changeFrequency: "hourly", priority: 0.6 },
    { url: url("/themes"), changeFrequency: "monthly", priority: 0.7 },
    { url: url("/how-to-play"), changeFrequency: "monthly", priority: 0.6 },
    { url: url("/learn"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/learn/play"), changeFrequency: "monthly", priority: 0.6 },
    { url: url("/learn/cheat-sheet"), changeFrequency: "yearly", priority: 0.7 },
    ...LESSONS.map((l) => ({ url: url(`/learn/${l.id}`), changeFrequency: "yearly" as const, priority: 0.5 })),
    { url: url("/faq"), changeFrequency: "monthly", priority: 0.5 },
    { url: url("/about"), changeFrequency: "yearly", priority: 0.4 },
    { url: url("/privacy"), changeFrequency: "yearly", priority: 0.2 },
    { url: url("/terms"), changeFrequency: "yearly", priority: 0.2 },
  ];

  for (const h of THEME_HUBS) {
    entries.push({ url: url(`/themes/${h.slug}`), lastModified: at(today), changeFrequency: "daily", priority: 0.7 });
  }

  for (const m of archiveMonths(today)) {
    const last = isoDay(m, daysInMonth(m));
    entries.push({
      url: url(monthHref(m)),
      lastModified: at(last < today ? addDays(last, 1) : today),
      changeFrequency: last < today ? "monthly" : "daily",
      priority: 0.6,
    });
  }

  // Past days only: today's page lives on the home page until its solutions unlock.
  for (let d = addDays(today, -1); d >= SITE.firstDay; d = addDays(d, -1)) {
    entries.push({ url: url(`/puzzles/${d}`), lastModified: at(addDays(d, 1)), changeFrequency: "monthly", priority: 0.5 });
  }
  return entries;
}
