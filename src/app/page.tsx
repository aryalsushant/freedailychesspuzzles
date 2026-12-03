import Link from "next/link";
import { TodayPlayer } from "@/components/player/today-player";
import { HomeJsonLd } from "@/components/json-ld";
import { fetchDaily } from "@/lib/supabase/server";
import { addDays, formatShortDate } from "@/lib/date";

export default async function Home() {
  const set = await fetchDaily();
  if (!set) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <div className="text-center">
          <h1 className="font-display text-4xl font-bold leading-tight text-ink">Couldn&apos;t load today&apos;s puzzles</h1>
          <p className="mt-3 text-ink-2">Try again in a minute, or play a past set from the archive.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/" prefetch={false} className="btn btn-primary">
              Try again
            </Link>
            <Link href="/puzzles" className="btn btn-secondary">
              Archive
            </Link>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-4 sm:px-6 sm:pt-6">
      <HomeJsonLd />
      <TodayPlayer
        initial={set}
        heading={
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h1 className="text-[0.95rem] font-semibold text-ink">
              Daily Chess Puzzles{" "}
              <span className="font-normal text-muted">
                No. {set.number} · {formatShortDate(set.day)}
              </span>
            </h1>
            <Link href={`/puzzles/${addDays(set.day, -1)}`} className="link text-sm">
              Yesterday&apos;s puzzles
            </Link>
          </div>
        }
      />
    </div>
  );
}
