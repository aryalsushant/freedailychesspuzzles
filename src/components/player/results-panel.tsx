"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatClock, msUntilNextSet } from "@/lib/date";
import { outcomeOf, shareText, totalMs, type PuzzleOutcome } from "@/lib/share";
import { SITE, SLOTS } from "@/lib/site";
import { supabaseBrowser } from "@/lib/supabase/browser";
import type { DailySet, Profile, PuzzleState } from "@/lib/types";
import { useNow } from "./clock";

const TILE: Record<PuzzleOutcome, string> = {
  clean: "bg-good text-white border-transparent",
  assisted: "bg-warn text-white border-transparent",
  failed: "bg-bad text-white border-transparent",
  open: "bg-transparent text-muted border-line",
};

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
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (mode !== "live") return;
    let alive = true;
    // give the server a moment to close the run, then fetch rank and streak
    const t = setTimeout(async () => {
      try {
        const [p, s] = await Promise.all([api.myProfile(), api.myStanding()]);
        if (!alive) return;
        setProfile(p);
        setStanding(s);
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
    url: mode === "practice" ? `${SITE.domain}/puzzles/${set.day}` : SITE.domain,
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

  const headline = flawless
    ? "Flawless."
    : solved === 6
      ? "All six solved."
      : solved === 0
        ? "Tough day."
        : `${solved} of 6 solved.`;

  return (
    <div className="flex flex-col gap-6 animate-rise">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Set #{set.number} {mode === "practice" ? "· Practice" : "· Complete"}
        </p>
        <h2 className="mt-1.5 font-display text-[2.4rem] leading-[1.05] tracking-tight text-ink">{headline}</h2>
      </header>

      <div className="rounded-xl border border-line bg-card p-5 shadow-card">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-[0.12em] text-muted">Total time</div>
            <div className="tabular font-mono text-4xl leading-tight text-ink">{formatClock(total)}</div>
          </div>
          {standing?.rank && mode === "live" && (
            <div className="text-right">
              <div className="text-[11px] uppercase tracking-[0.12em] text-muted">Today</div>
              <div className="tabular font-display text-2xl text-ink">
                #{standing.rank}
                <span className="text-base text-muted"> of {standing.of}</span>
              </div>
            </div>
          )}
        </div>
        <ol className="mt-5 grid grid-cols-6 gap-1.5">
          {list.map((s, i) => {
            const o = outcomeOf(s);
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => onReview(i)}
                  title={`Review puzzle ${i + 1}`}
                  className={`flex aspect-square w-full flex-col items-center justify-center rounded-md border text-xs transition-transform hover:-translate-y-0.5 ${TILE[o]}`}
                  style={{ animation: `pop 380ms ${i * 70}ms cubic-bezier(0.2,1.4,0.4,1) both` }}
                >
                  <span className="font-display text-base leading-none">{i + 1}</span>
                </button>
                <div className="tabular mt-1 text-center font-mono text-[11px] text-muted">
                  {s?.finished ? formatClock((s.elapsedMs ?? 0) + s.penaltyMs) : "–"}
                </div>
              </li>
            );
          })}
        </ol>
        <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center text-sm">
          <Stat label="Mistakes" value={list.reduce((a, s) => a + (s?.mistakes ?? 0), 0)} />
          <Stat label="Hints" value={list.reduce((a, s) => a + (s?.hints ?? 0), 0)} />
          <Stat label="Streak" value={mode === "live" ? (profile?.streak ?? "–") : "–"} />
        </dl>
      </div>

      <button
        type="button"
        onClick={share}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-ink text-sm font-medium text-paper transition-transform hover:-translate-y-px"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" />
        </svg>
        {copied ? "Copied to clipboard" : "Share result"}
      </button>
      <pre className="whitespace-pre-wrap rounded-lg border border-dashed border-line px-4 py-3 font-mono text-xs leading-relaxed text-ink-2">{text}</pre>

      {mode === "live" ? <NextSet /> : (
        <p className="text-sm text-muted">
          Practice sets don&apos;t affect your streak.{" "}
          <Link href="/" className="text-accent underline underline-offset-2">Play today&apos;s set</Link>
        </p>
      )}

      {mode === "live" && <GuestCta />}

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <Link href={mode === "live" ? "/leaderboard" : `/leaderboard/${set.day}`} className="text-accent underline underline-offset-2">
          Leaderboard
        </Link>
        <Link href="/puzzles" className="text-accent underline underline-offset-2">
          Play past sets
        </Link>
        <span className="text-muted">
          {SLOTS.map((s) => s.label).join(" → ")}
        </span>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className="tabular mt-0.5 font-display text-xl text-ink">{value}</dd>
    </div>
  );
}

function NextSet() {
  const now = useNow(true, 1000);
  const ms = now ? msUntilNextSet(now) : null;
  return (
    <div className="flex items-center justify-between rounded-lg border border-line px-4 py-3">
      <span className="text-sm text-ink-2">Next set in</span>
      <span className="tabular font-mono text-lg text-ink" suppressHydrationWarning>
        {formatClock(ms)}
      </span>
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
    <div className="rounded-xl border border-accent/30 bg-accent/5 p-5">
      <h3 className="font-display text-xl text-ink">Keep your streak</h3>
      <p className="mt-1 text-sm leading-relaxed text-ink-2">
        You&apos;re playing as a guest. Create a free account to save today&apos;s result, keep your streak on any device and
        appear on the leaderboard.
      </p>
      <Link
        href="/account?mode=signup"
        className="mt-4 inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink"
      >
        Create free account
      </Link>
    </div>
  );
}
