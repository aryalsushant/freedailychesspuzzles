"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatClock, msUntilNextSet } from "@/lib/date";
import { outcomeOf, shareText, totalMs } from "@/lib/share";
import { encodeResult } from "@/lib/share-code";
import { SITE, SLOTS } from "@/lib/site";
import { supabaseBrowser } from "@/lib/supabase/browser";
import type { DailySet, LeaderboardRow, PeriodRow, Profile, PuzzleState } from "@/lib/types";
import { LeaderboardTable } from "@/components/social";
import { useNow } from "./clock";

export function ResultsPanel({
  set,
  states,
  mode,
  onReview,
}: {
  set: DailySet;
  states: Record<number, PuzzleState>;
  mode: "live" | "practice";
  onReview: (idx: number) => void;
}) {
  const list = set.puzzles.map((_, i) => states[i]);
  const solved = list.filter((s) => s && s.finished && !s.revealed).length;
  const total = totalMs(list);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [standing, setStanding] = useState<{ rank: number | null; of: number } | null>(null);
  const [top, setTop] = useState<LeaderboardRow[] | null>(null);
  const [friends, setFriends] = useState<LeaderboardRow[] | null>(null);
  const [week, setWeek] = useState<PeriodRow | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (mode !== "live") return;
    let alive = true;
    // give the server a moment to close the run, then fetch rank, streak and the top five
    const t = setTimeout(async () => {
      try {
        const [p, s, lb, fr, wk] = await Promise.all([
          api.myProfile(),
          api.myStanding(),
          api.leaderboard(undefined, 5),
          // you plus the players you follow; guests can't follow, so this is empty for them
          api.leaderboard(undefined, 5, null, "following").catch(() => []),
          // includes your own row when you're ranked (accounts with a username)
          api.periodLeaderboard("week", 1).catch(() => [] as PeriodRow[]),
        ]);
        if (!alive) return;
        setProfile(p);
        setStanding(s);
        setTop(lb);
        setFriends(fr);
        setWeek(wk.find((row) => row.is_me) ?? null);
        window.dispatchEvent(new Event("profile-updated"));
      } catch {
        // stats are a nice-to-have
      }
    }, 400);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [mode]);

  const text = shareText({
    number: set.number,
    states: list,
    streak: profile?.streak,
    rank: standing,
    practice: mode === "practice",
    // links to a card with this result's grid and time
    url: `${SITE.domain}/s/${encodeResult({ number: set.number, states: list, streak: mode === "live" ? profile?.streak : null })}`,
  });

  const share = async () => {
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text });
        return;
      }
    } catch {
      // fall through to copy
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const times = list.map((st) => (st?.finished ? (st.elapsedMs ?? 0) + st.penaltyMs : 0));
  const slowest = Math.max(1, ...times);
  const mistakes = list.reduce((acc, st) => acc + (st?.mistakes ?? 0), 0);
  const hints = list.reduce((acc, st) => acc + (st?.hints ?? 0), 0);
  const shown = list.filter((st) => st?.revealed).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="card p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-ink">Results</h2>
          <span className="text-sm text-muted">
            No. {set.number}
            {mode === "practice" && " · Practice"}
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
          <Stat label="Solved" value={`${solved}/6`} />
          <Stat label="Time" value={formatClock(total)} />
          <Stat label="Rank" value={standing?.rank && mode === "live" ? `#${standing.rank}` : "–"} />
          <Stat label="Streak" value={profile && mode === "live" ? profile.streak : "–"} />
        </dl>
        {mode === "live" && (standing?.rank || week) && (
          <p className="mt-2 text-center text-xs text-muted">
            {standing?.rank ? `Rank today out of ${standing.of} players` : ""}
            {standing?.rank && week ? " · " : ""}
            {week && (
              <Link href="/leaderboard" className="underline underline-offset-2 hover:text-ink">
                #{week.rank} this week
              </Link>
            )}
          </p>
        )}

        <h3 className="mt-6 text-sm font-semibold text-ink">Time per puzzle</h3>
        <ol className="mt-2 space-y-1.5">
          {list.map((st, i) => {
            const o = outcomeOf(st);
            const slot = SLOTS[set.puzzles[i].slot - 1];
            const pct = Math.max(12, Math.round((times[i] / slowest) * 100));
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => onReview(i)}
                  className="group flex w-full items-center gap-2 text-left"
                  aria-label={`Review puzzle ${i + 1}, ${slot.label}`}
                >
                  <span className="w-3 text-sm tabular text-ink-2">{i + 1}</span>
                  <span className="relative h-6 flex-1">
                    <span
                      className={`absolute inset-y-0 left-0 flex items-center justify-end rounded-sm px-2 text-xs font-semibold text-white ${BAR[o]}`}
                      style={{ width: `${pct}%` }}
                    >
                      <span className="tabular">{st?.finished ? formatClock(times[i]) : "–"}</span>
                    </span>
                  </span>
                  <span className="hidden w-24 text-xs text-muted group-hover:text-ink sm:block">{slot.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-xs text-muted">
          {mistakes} {mistakes === 1 ? "mistake" : "mistakes"} · {hints} {hints === 1 ? "hint" : "hints"} · {shown}{" "}
          {shown === 1 ? "solution" : "solutions"} shown. Click a puzzle to replay its solution.
        </p>

        <div className="mt-5 flex items-center gap-4 border-t border-line pt-5">
          {mode === "live" ? (
            <NextSet />
          ) : (
            <p className="flex-1 text-sm text-ink-2">
              Practice doesn&apos;t count toward your streak.{" "}
              <Link href="/" className="link">
                Today&apos;s puzzles
              </Link>
            </p>
          )}
          <button type="button" onClick={share} className="btn flex-1 border-good bg-good text-white hover:opacity-90">
            {copied ? "Copied" : "Share"}
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" />
            </svg>
          </button>
        </div>
      </div>

      {mode === "live" && <GuestCta />}

      {mode === "live" && friends && friends.some((r) => !r.is_me) && (
        <div className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold text-ink">People you follow</h3>
            <Link href="/account" className="link text-sm">
              Manage
            </Link>
          </div>
          <LeaderboardTable rows={friends} limit={5} compact caption="Today, you and the players you follow" />
        </div>
      )}

      {mode === "live" && top && top.length > 0 && (
        <div className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold text-ink">Fastest today</h3>
            <Link href="/leaderboard" className="link text-sm">
              Leaderboard
            </Link>
          </div>
          <LeaderboardTable rows={top} limit={5} compact />
        </div>
      )}

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <Link href={mode === "live" ? "/leaderboard" : `/leaderboard/${set.day}`} className="link">
          Leaderboard
        </Link>
        <Link href="/puzzles" className="link">
          Archive
        </Link>
        <Link href="/stats" className="link">
          Your stats
        </Link>
      </div>
    </div>
  );
}

const BAR: Record<ReturnType<typeof outcomeOf>, string> = {
  clean: "bg-good",
  assisted: "bg-warn",
  failed: "bg-line-2",
  open: "bg-line-2",
};

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="mt-1 text-xs text-ink-2">{label}</dt>
      <dd className="tabular text-[1.7rem] font-semibold leading-none text-ink">{value}</dd>
    </div>
  );
}

function NextSet() {
  const now = useNow(true, 1000);
  const ms = now ? msUntilNextSet(now) : null;
  return (
    <div className="flex-1 text-center">
      <div className="text-xs font-semibold text-ink">Next puzzles in</div>
      <div className="tabular text-2xl font-semibold text-ink">{formatClock(ms)}</div>
    </div>
  );
}

function GuestCta() {
  const [anon, setAnon] = useState(false);
  useEffect(() => {
    supabaseBrowser()
      .auth.getUser()
      .then(({ data }) => setAnon(Boolean(data.user?.is_anonymous)));
  }, []);
  if (!anon) return null;
  return (
    <div className="card p-5">
      <p className="text-sm leading-relaxed text-ink-2">
        You&apos;re playing as a guest. Create a free account to keep your streak on any device and appear on the
        leaderboard. Today&apos;s result carries over.
      </p>
      <Link href="/account?mode=signup" className="btn btn-primary btn-sm mt-3">
        Create account
      </Link>
    </div>
  );
}
