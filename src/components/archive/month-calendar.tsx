import Link from "next/link";
import { SITE } from "@/lib/site";
import { setNumber, formatLongDate } from "@/lib/date";
import { type Month, daysInMonth, isoDay, monthHref, monthLabel, dayHref } from "@/lib/calendar";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function MonthCalendar({
  month,
  today,
  headingLevel = 2,
  linkHeading = true,
}: {
  month: Month;
  today: string;
  headingLevel?: 2 | 3;
  linkHeading?: boolean;
}) {
  const first = new Date(Date.UTC(month.year, month.month - 1, 1)).getUTCDay();
  const total = daysInMonth(month);
  const cells: (number | null)[] = [
    ...Array.from({ length: first }, () => null),
    ...Array.from({ length: total }, (_, i) => i + 1),
  ];
  const H = headingLevel === 2 ? "h2" : "h3";
  const label = monthLabel(month);

  return (
    <section aria-label={label}>
      <H className="font-display text-2xl tracking-[-0.01em] text-ink">
        {linkHeading ? (
          <Link href={monthHref(month)} className="underline-offset-4 hover:underline">
            {label}
          </Link>
        ) : (
          label
        )}
      </H>
      <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-1.5" role="list">
        {WEEKDAYS.map((w) => (
          <div key={w} aria-hidden="true" className="pb-1 text-center text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-muted">
            <span className="sm:hidden">{w[0]}</span>
            <span className="hidden sm:inline">{w}</span>
          </div>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <div key={`e${i}`} aria-hidden="true" />;
          const iso = isoDay(month, d);
          const published = iso >= SITE.firstDay && iso <= today;
          const isToday = iso === today;
          if (!published) {
            return (
              <div
                key={iso}
                role="listitem"
                className="flex aspect-square flex-col rounded-md border border-dashed border-line/70 p-1.5 text-muted/60 sm:aspect-[5/4] sm:p-2"
              >
                <span className="tabular text-sm">{d}</span>
              </div>
            );
          }
          const n = setNumber(iso);
          return (
            <Link
              key={iso}
              role="listitem"
              href={dayHref(iso)}
              aria-label={`${formatLongDate(iso)}, set #${n}${isToday ? ", today" : ""}`}
              className={`group flex aspect-square flex-col justify-between rounded-md border p-1.5 transition-colors sm:aspect-[5/4] sm:p-2 ${
                isToday
                  ? "border-accent bg-accent text-accent-ink"
                  : "border-line bg-card text-ink hover:border-ink-2"
              }`}
            >
              <span className="font-display tabular text-base leading-none sm:text-lg">{d}</span>
              <span
                className={`tabular hidden text-[0.7rem] leading-none sm:block ${
                  isToday ? "text-accent-ink/80" : "text-muted group-hover:text-ink-2"
                }`}
              >
                {isToday ? "Today" : `#${n}`}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
