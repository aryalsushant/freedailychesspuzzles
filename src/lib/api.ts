"use client";
import { supabaseBrowser } from "./supabase/browser";
import type {
  DailySet, DayStats, HintResult, LeaderboardRow, MoveResult, Profile, PuzzleState, RunState, StreakRow,
} from "./types";

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabaseBrowser().rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

let sessionPromise: Promise<void> | null = null;

/** Make sure the visitor has a session; guests get an anonymous one. */
export function ensureSession(): Promise<void> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const sb = supabaseBrowser();
      const { data } = await sb.auth.getSession();
      if (data.session) {
        // A stored token can outlive its user (account deleted on request).
        // Ask the server; only a definite "no such user" drops the session.
        const { error: userError } = await sb.auth.getUser();
        const gone = userError && (userError.status === 401 || userError.status === 403 || userError.code === "user_not_found");
        if (!gone) return;
        await sb.auth.signOut({ scope: "local" });
      }
      const { error } = await sb.auth.signInAnonymously();
      if (error) throw error;
    })().catch((e) => {
      sessionPromise = null;
      throw e;
    });
  }
  return sessionPromise;
}

export const api = {
  getDaily: (day?: string) => rpc<DailySet>("get_daily", day ? { p_day: day } : {}),
  myRun: async () => {
    await ensureSession();
    return rpc<RunState | null>("my_run");
  },
  openPuzzle: async (idx: number) => {
    await ensureSession();
    return rpc<PuzzleState>("open_puzzle", { p_idx: idx });
  },
  playMove: (idx: number, uci: string, isMate: boolean) =>
    rpc<MoveResult>("play_move", { p_idx: idx, p_uci: uci, p_is_mate: isMate }),
  useHint: (idx: number, level: 1 | 2) => rpc<HintResult>("use_hint", { p_idx: idx, p_level: level }),
  reveal: (idx: number) => rpc<PuzzleState>("reveal_solution", { p_idx: idx }),
  myProfile: () => rpc<Profile | null>("my_profile"),
  setProfile: (username: string, country?: string | null) =>
    rpc<unknown>("set_profile", { p_username: username, p_country: country ?? null }),
  myStanding: (day?: string) => rpc<{ rank: number | null; of: number }>("my_standing", day ? { p_day: day } : {}),
  myHistory: (limit = 60) =>
    rpc<{ day: string; number: number; solved: number; total_ms: number; mistakes: number; hints: number }[]>(
      "my_history", { p_limit: limit }),
  leaderboard: (day?: string, limit = 100, country?: string | null) =>
    rpc<LeaderboardRow[]>("get_leaderboard", {
      p_day: day ?? null,
      p_limit: limit,
      ...(country ? { p_country: country } : {}),
    }),
  streakLeaderboard: (limit = 100) => rpc<StreakRow[]>("get_streak_leaderboard", { p_limit: limit }),
  dayStats: (day?: string) => rpc<DayStats>("get_day_stats", day ? { p_day: day } : {}),
};
