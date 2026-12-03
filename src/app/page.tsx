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
          <h1 className="font-display text-4xl leading-tight text-ink">Today&apos;s set didn&apos;t load</h1>
          <p className="mt-3 text-ink-2">The server didn&apos;t answer. Try again, or play an older set.</p>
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
          <div className="flex items-center justify-between gap-3">
            <h1 className="flex items-center gap-2">
              <span className="sr-only">Daily Chess Puzzles</span>
              <span className="chip font-display h-8 text-sm font-normal tracking-wide">No. {set.number}</span>
              <span className="chip h-8 text-sm">{formatShortDate(set.day)}</span>
            </h1>
            <Link href={`/puzzles/${addDays(set.day, -1)}`} className="btn btn-sm h-8 px-3 text-[0.8rem]">
              Yesterday
            </Link>
          </div>
        }
      />
    </div>
  );
}
