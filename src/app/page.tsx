import Link from "next/link";
import { TodayPlayer } from "@/components/player/today-player";
import { HomeJsonLd } from "@/components/json-ld";
import { fetchDaily } from "@/lib/supabase/server";
import { addDays, formatLongDate } from "@/lib/date";

export default async function Home() {
  const set = await fetchDaily();
  if (!set) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <div className="card p-8 text-center">
          <h1 className="font-display text-4xl font-black leading-tight text-ink">Today&apos;s puzzles are on their way.</h1>
          <p className="mt-3 text-ink-2">We couldn&apos;t load the set. Refresh in a moment, or play a past one.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/" prefetch={false} className="btn btn-primary">
              Try again
            </Link>
            <Link href="/puzzles" className="btn btn-secondary">
              Past sets
            </Link>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-5 sm:px-6 sm:pt-8">
      <HomeJsonLd />
      <TodayPlayer
        initial={set}
        heading={
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip bg-sun text-[#14152b]">No. {set.number}</span>
              <span className="text-sm font-semibold text-muted">{formatLongDate(set.day)}</span>
            </div>
            <h1 className="mt-3 font-display text-[2.3rem] font-black leading-[0.95] tracking-tight text-ink">
              Today&apos;s chess puzzles
            </h1>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-2">
              Six puzzles from beginner to master. Same set for everyone, new at midnight UTC.{" "}
              <Link href={`/puzzles/${addDays(set.day, -1)}`} className="link">
                Yesterday&apos;s set
              </Link>
            </p>
          </div>
        }
      />
    </div>
  );
}
