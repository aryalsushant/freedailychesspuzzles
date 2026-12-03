import Link from "next/link";
import { TodayPlayer } from "@/components/player/today-player";
import { fetchDaily } from "@/lib/supabase/server";
import { addDays, formatLongDate } from "@/lib/date";

export default async function Home() {
  const set = await fetchDaily();
  if (!set) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-4xl">Today&apos;s puzzles are on their way.</h1>
        <p className="mt-3 text-muted">We couldn&apos;t load the set. Refresh in a moment.</p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-5 sm:px-6 sm:pt-8">
      <TodayPlayer
        initial={set}
        heading={
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              No. {set.number} · {formatLongDate(set.day)}
            </p>
            <h1 className="mt-1 font-display text-[2rem] leading-[1.05] tracking-tight text-ink">
              Today&apos;s chess puzzles
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">
              Six puzzles, beginner to master, the same for everyone.{" "}
              <Link href={`/puzzles/${addDays(set.day, -1)}`} className="text-accent underline underline-offset-2">
                Yesterday&apos;s set
              </Link>
            </p>
          </div>
        }
      />
    </div>
  );
}
