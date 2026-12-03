"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatClock, msUntilNextSet } from "@/lib/date";
import { outcomeOf, shareText, totalMs } from "@/lib/share";
import { encodeResult } from "@/lib/share-code";
import { SITE, SLOTS } from "@/lib/site";
import { supabaseBrowser } from "@/lib/supabase/browser";
import type { DailySet, LeaderboardRow, Profile, PuzzleState } from "@/lib/types";
import { LeaderboardTable, StreakFlame } from "@/components/social";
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
  const flawless = list.every((s) => s && s.finished && !s.revealed && s.mistakes === 0 && s.hints === 0);
  const total = totalMs(list);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [standing, setStanding] = useState<{ rank: number | null; of: number } | null>(null);
  const [top, setTop] = useState<LeaderboardRow[] | null>(null);
  const [friends, setFriends] = useState<LeaderboardRow[] | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (mode !== "live") return;
    let alive = true;
    // give the server a moment to close the run, then fetch rank, streak and the top five
    const t = setTimeout(async () => {
      try {
        const [p, s, lb, fr] = await Promise.all([
          api.myProfile(),
          api.myStanding(),
          api.leaderboard(undefined, 5),
          // you plus the players you follow; guests can't follow, so this is empty for them
          api.leaderboard(undefined, 5, null, "following").catch(() => []),
        ]);
        if (!alive) return;
        setProfile(p);
        setStanding(s);
        setTop(lb);
        setFriends(fr);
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

  const stamp = flawless ? "Flawless" : solved === 6 ? "6 / 6" : `${solved} / 6`;
  const line = flawless
    ? "Every puzzle, no mistakes, no hints."
    : solved === 6
      ? "All six solved."
      : solved === 0
        ? "Tough set. Tomorrow's another."
        : `You solved ${solved} of 6.`;

  return (
    <div className="flex flex-col gap-4">
      <div className="card relative overflow-hidden p-5">
        <Burst />
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="label">
              No. {set.number}
              {mode === "practice" && " · Practice"}
            </div>
            <div
              className="mt-2 inline-block animate-stamp rounded-xl border-[3px] border-edge bg-sun px-3 py-1 font-display text-[2rem] font-black uppercase leading-none tracking-tight text-[#14152b] shadow-[3px_3px_0_var(--edge)]"
            >
              {stamp}
            </div>
            <p className="mt-3 text-sm font-semibold text-ink-2">{line}</p>
          </div>
          {profile && profile.streak > 0 && mode === "live" && (
            <div className="animate-squash">
              <StreakFlame n={profile.streak} />
            </div>
          )}
        </div>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <div className="label">Total time</div>
            <div className="tabular font-mono text-[2.6rem] font-bold leading-none tracking-tight text-ink">{formatClock(total)}</div>
          </div>
          {standing?.rank && mode === "live" && (
            <div className="text-right">
              <div className="label">Rank today</div>
              <div className="tabular font-display text-3xl font-extrabold text-ink">
                #{standing.rank}
                <span className="text-base font-semibold text-muted"> / {standing.of}</span>
              </div>
            </div>
          )}
        </div>

        <ol className="mt-5 grid grid-cols-6 gap-2">
          {list.map((s, i) => {
            const o = outcomeOf(s);
            const slot = SLOTS[set.puzzles[i].slot - 1];
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => onReview(i)}
                  title={`Review puzzle ${i + 1}`}
                  className={`relative grid aspect-square w-full place-items-center rounded-xl border-2 border-edge shadow-[0_3px_0_var(--edge)] transition-transform hover:-translate-y-0.5 ${o === "failed" ? "hatch" : ""}`}
                  style={{
                    backgroundColor: o === "failed" ? "var(--paper-2)" : slot.color,
                    animation: `pop 380ms ${i * 80}ms cubic-bezier(0.2,1.4,0.4,1) both`,
                  }}
                >
                  <span className={`font-display text-lg font-extrabold ${slot.slot === 6 && o !== "failed" ? "text-on-lvl-6" : "text-[#14152b]"}`}>
                    {i + 1}
                  </span>
                  {o === "assisted" && (
                    <span className="absolute -right-1.5 -top-1.5 size-3.5 rounded-full border-2 border-edge bg-warn" />
                  )}
                </button>
                <div className="tabular mt-1.5 text-center font-mono text-[0.7rem] font-semibold text-muted">
                  {s?.finished ? formatClock((s.elapsedMs ?? 0) + s.penaltyMs) : "–"}
                </div>
              </li>
            );
          })}
        </ol>

        <dl className="mt-4 grid grid-cols-3 gap-2 border-t-2 border-edge pt-4 text-center">
          <Stat label="Mistakes" value={list.reduce((a, s) => a + (s?.mistakes ?? 0), 0)} />
          <Stat label="Hints" value={list.reduce((a, s) => a + (s?.hints ?? 0), 0)} />
          <Stat label="Revealed" value={list.filter((s) => s?.revealed).length} />
        </dl>
      </div>

      <button type="button" onClick={share} className="btn btn-primary h-14 text-base">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" />
        </svg>
        {copied ? "Copied! Paste it anywhere" : "Share your result"}
      </button>

      {mode === "live" ? (
        <NextSet />
      ) : (
        <p className="text-sm text-ink-2">
          Practice sets don&apos;t touch your streak.{" "}
          <Link href="/" className="link">
            Play today&apos;s set
          </Link>
        </p>
      )}

      {mode === "live" && <GuestCta />}

      {mode === "live" && friends && friends.some((r) => !r.is_me) && (
        <div className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-lg font-extrabold text-ink">Among people you follow</h3>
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
            <h3 className="font-display text-lg font-extrabold text-ink">Fastest today</h3>
            <Link href="/leaderboard" className="link text-sm">
              Full board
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
          Past sets
        </Link>
        <Link href="/stats" className="link">
          Your stats
        </Link>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="tabular font-display text-2xl font-extrabold text-ink">{value}</dd>
    </div>
  );
}

function NextSet() {
  const now = useNow(true, 1000);
  const ms = now ? msUntilNextSet(now) : null;
  return (
    <div className="card flex items-center justify-between px-4 py-3">
      <span className="font-semibold text-ink-2">Next set in</span>
      <span className="tabular font-mono text-xl font-bold text-ink">{formatClock(ms)}</span>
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
    <div className="card border-accent p-5" style={{ boxShadow: "4px 4px 0 var(--accent)" }}>
      <h3 className="font-display text-xl font-extrabold text-ink">Keep your streak alive</h3>
      <p className="mt-1 text-sm leading-relaxed text-ink-2">
        You&apos;re playing as a guest. Make a free account to save today&apos;s result, keep your streak on any device and
        get on the leaderboard.
      </p>
      <Link href="/account?mode=signup" className="btn btn-accent btn-sm mt-4">
        Create free account
      </Link>
    </div>
  );
}

const CHIP_COLORS = ["var(--lvl-1)", "var(--lvl-2)", "var(--lvl-3)", "var(--lvl-4)", "var(--lvl-5)", "var(--lvl-6)"];
// Deterministic so server and client render the same chips
const CHIPS = Array.from({ length: 22 }, (_, i) => {
  const a = (i * 137.5 * Math.PI) / 180;
  const r = 70 + ((i * 53) % 90);
  return {
    left: 18 + ((i * 37) % 64),
    dx: Math.round(Math.cos(a) * r),
    dy: Math.round(Math.abs(Math.sin(a)) * r + 120),
    rot: ((i * 71) % 360) - 180,
    delay: (i % 6) * 30,
    size: 8 + (i % 3) * 3,
    color: CHIP_COLORS[i % 6],
  };
});

/** One-shot burst of square chips in the six level colours. */
function Burst() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-6 h-0">
      {CHIPS.map((c, i) => (
        <span
          key={i}
          className="absolute rounded-[3px] border-2 border-edge"
          style={
            {
              left: `${c.left}%`,
              width: c.size,
              height: c.size,
              background: c.color,
              animation: `chip-fall 1100ms ${200 + c.delay}ms cubic-bezier(0.2, 0.6, 0.4, 1) both`,
              "--dx": `${c.dx}px`,
              "--dy": `${c.dy}px`,
              "--rot": `${c.rot}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
