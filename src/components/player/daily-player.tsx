"use client";
import type { DailySet } from "@/lib/types";

export interface DailyPlayerProps {
  set: DailySet;
  /** Which puzzle to open first (0-5). */
  initialIdx?: number;
}

/**
 * Interactive player for a daily set. Today's set is validated by the server
 * and counts for streaks and the leaderboard; past sets are practice only.
 * (Placeholder until the player lands.)
 */
export function DailyPlayer({ set }: DailyPlayerProps) {
  return (
    <div className="grid aspect-square w-full max-w-[640px] place-items-center rounded-lg bg-paper-2 text-muted">
      Set #{set.number}
    </div>
  );
}
