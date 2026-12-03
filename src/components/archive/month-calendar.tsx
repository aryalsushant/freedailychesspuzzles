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
    <section aria-label={label} className="panel px-3 pb-4 pt-10 sm:px-5">
      <H className="plaque">
        {linkHeading ? (
          <Link href={monthHref(month)} className="underline-offset-4 hover:underline">
            {label}
          </Link>
        ) : (
          label
        )}
      </H>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2" role="list">
        {WEEKDAYS.map((w) => (
          <div key={w} aria-hidden="true" className="label pb-0.5 text-center">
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
                className="well flex aspect-square flex-col p-1.5 text-line-2 sm:aspect-[5/4] sm:p-2"
              >
                <span className="tabular text-xs font-semibold sm:text-sm">{d}</span>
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
              className={`group flex aspect-square flex-col justify-between rounded-[10px] border-[2.5px] border-ui p-1.5 shadow-[inset_0_2px_0_rgb(255_255_255/0.4),0_3px_0_var(--ui)] transition-transform active:translate-y-0.5 sm:aspect-[5/4] sm:p-2 ${
                isToday ? "bg-good text-white" : "bg-card text-ink hover:brightness-105"
              }`}
            >
              <span className="font-display tabular text-base leading-none sm:text-xl">{d}</span>
              <span
                className={`tabular hidden text-[0.68rem] font-semibold leading-none sm:block ${
                  isToday ? "text-white" : "text-muted group-hover:text-ink-2"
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
