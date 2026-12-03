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
import { SignupPopup } from "./signup-popup";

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
          // you plus the players you follow; guests can't follow, so this is just their own row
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
      <div className="panel px-4 pb-5 pt-10 sm:px-5">
        <h2 className={`plaque ${solved === 6 ? "plaque-go" : ""}`}>
          Results
          {mode === "practice" && <span className="text-sm opacity-80">Practice</span>}
        </h2>

        <dl className="grid grid-cols-4 gap-2 text-center">
          <Stat label="Solved" value={`${solved}/6`} />
          <Stat label="Time" value={formatClock(total)} />
          <Stat label="Rank" value={standing?.rank && mode === "live" ? `#${standing.rank}` : "–"} />
          <Stat label="Streak" value={profile && mode === "live" ? profile.streak : "–"} />
        </dl>
        {mode === "live" && (standing?.rank || week) && (
          <p className="mt-2 flex justify-center gap-4 text-xs text-muted">
            {standing?.rank ? <span>{standing.of} players today</span> : null}
            {week && (
              <Link href="/leaderboard" className="underline underline-offset-2 hover:text-ink">
                #{week.rank} this week
              </Link>
            )}
          </p>
        )}

        <div className="mt-5 flex items-baseline justify-between">
          <h3 className="label">Time per puzzle</h3>
          <span className="text-xs text-muted">Tap to replay</span>
        </div>
        <ol className="mt-2 space-y-2">
          {list.map((st, i) => {
            const o = outcomeOf(st);
            const slot = SLOTS[set.puzzles[i].slot - 1];
            const pct = Math.max(14, Math.round((times[i] / slowest) * 100));
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => onReview(i)}
                  className="group flex w-full items-center gap-2.5 text-left"
                  aria-label={`Replay puzzle ${i + 1}, ${slot.label}`}
                >
                  <span className="font-display w-4 text-lg text-ink">{i + 1}</span>
                  <span className="meter h-6 flex-1 group-hover:brightness-110">
                    <span className="meter-fill" style={{ width: `${pct}%`, ["--fill" as string]: BAR[o] }} />
                    <span className="font-display tabular absolute inset-y-0 right-2.5 flex items-center text-sm text-white [text-shadow:0_1.5px_0_rgb(0_0_0/0.4)]">
                      {st?.finished ? formatClock(times[i]) : "–"}
                    </span>
                  </span>
                  <span className="hidden w-24 text-xs text-muted group-hover:text-ink sm:block">{slot.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Mini label="Mistakes" value={mistakes} />
          <Mini label="Hints" value={hints} />
          <Mini label="Shown" value={shown} />
        </div>

        <div className="mt-5 flex items-stretch gap-3">
          {mode === "live" ? (
            <NextSet />
          ) : (
            <Link href="/" className="btn flex-1">
              Today
            </Link>
          )}
          <button type="button" onClick={share} className="btn btn-go h-auto min-h-[3.25rem] flex-1">
            {copied ? "Copied" : "Share"}
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" />
            </svg>
          </button>
        </div>
        {mode === "practice" && <p className="mt-3 text-center text-xs text-muted">Practice runs don&apos;t count toward streaks.</p>}
      </div>

      {mode === "live" && <SignupPopup day={set.day} solved={solved} totalMs={total} rank={standing?.rank ?? null} />}
      {mode === "live" && <GuestCta rank={standing?.rank ?? null} />}

      {mode === "live" && friends && friends.some((r) => !r.is_me) && (
        <div className="panel px-4 pb-4 pt-9">
          <h3 className="plaque">Following</h3>
          <LeaderboardTable rows={friends} limit={5} compact caption="Today, you and the players you follow" />
          <Link href="/account" className="mt-3 block text-center text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">
            Manage
          </Link>
        </div>
      )}

      {mode === "live" && top && top.length > 0 && (
        <div className="panel px-4 pb-4 pt-9">
          <h3 className="plaque">Top 5 today</h3>
          <LeaderboardTable rows={top} limit={5} compact />
        </div>
      )}

      <div className="grid grid-cols-3 gap-2.5">
        <Link href={mode === "live" ? "/leaderboard" : `/leaderboard/${set.day}`} className="btn btn-sm px-2">
          Leaderboard
        </Link>
        <Link href="/puzzles" className="btn btn-sm px-2">
          Archive
        </Link>
        <Link href="/stats" className="btn btn-sm px-2">
          Stats
        </Link>
      </div>
    </div>
  );
}

const BAR: Record<ReturnType<typeof outcomeOf>, string> = {
  clean: "var(--good)",
  assisted: "var(--warn)",
  failed: "#878a8c",
  open: "#878a8c",
};

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="well flex flex-col-reverse px-1 py-2">
      <dt className="label mt-1 text-[0.7rem]">{label}</dt>
      <dd className="font-display tabular text-[1.65rem] leading-none text-ink">{value}</dd>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <div className="well flex items-center justify-center gap-2 px-2 py-1.5 text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-display tabular text-lg text-ink">{value}</span>
    </div>
  );
}

function NextSet() {
  const now = useNow(true, 1000);
  const ms = now ? msUntilNextSet(now) : null;
  return (
    <div className="well flex-1 py-1.5 text-center">
      <div className="label text-[0.7rem]">Next set in</div>
      <div className="font-display tabular text-2xl text-ink">{formatClock(ms)}</div>
    </div>
  );
}

/** After the popup is closed, a small reminder stays under the results for guests. */
function GuestCta({ rank }: { rank: number | null }) {
  const [anon, setAnon] = useState(false);
  useEffect(() => {
    supabaseBrowser()
      .auth.getUser()
      .then(({ data }) => setAnon(Boolean(data.user?.is_anonymous)));
  }, []);
  if (!anon) return null;
  return (
    <div className="card flex items-center gap-3 px-4 py-3.5">
      <p className="min-w-0 flex-1 text-sm text-ink-2">
        {rank ? (
          <>
            You&apos;re <strong className="text-ink">#{rank}</strong> today as Anonymous. Sign up to claim it.
          </>
        ) : (
          "Your streak stays on this device. Sign up to keep it everywhere."
        )}
      </p>
      <Link href="/account?mode=signup" className="btn btn-sm btn-go shrink-0">
        Sign up
      </Link>
    </div>
  );
}
