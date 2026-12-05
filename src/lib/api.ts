"use client";
import { supabaseBrowser } from "./supabase/browser";
import type {
  DailySet, DayStats, HintResult, LeaderboardRow, MoveResult, Period, PeriodRow, Profile, PuzzleState, RunState, StreakRow,
} from "./types";

async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabaseBrowser().rpc(fn, args);
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  return data as T;
}

/**
 * A stored token can outlive its user (an account deleted on request). The
 * token still verifies, so the first sign is a foreign-key error when the
 * server writes a row for that user. Start a fresh guest session and retry
 * once, instead of checking the user on every page load.
 */
async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  try {
    return await call<T>(fn, args);
  } catch (e) {
    if ((e as { code?: string }).code !== "23503") throw e;
    await resetSession();
    return call<T>(fn, args);
  }
}

let sessionPromise: Promise<void> | null = null;

/** Make sure the visitor has a session; guests get an anonymous one. */
export function ensureSession(): Promise<void> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const sb = supabaseBrowser();
      const { data } = await sb.auth.getSession();
      if (data.session) return;
      const { error } = await sb.auth.signInAnonymously();
      if (error) throw error;
    })().catch((e) => {
      sessionPromise = null;
      throw e;
    });
  }
  return sessionPromise;
}

async function resetSession() {
  await supabaseBrowser().auth.signOut({ scope: "local" });
  sessionPromise = null;
  await ensureSession();
}

export const api = {
  getDaily: (day?: string) => rpc<DailySet>("get_daily", day ? { p_day: day } : {}),
  // No session yet means nothing to restore. Don't create a guest just for
  // looking: crawlers and visitors who never press Play stay out of auth.users.
  myRun: async () => {
    const { data } = await supabaseBrowser().auth.getSession();
    if (!data.session) return null;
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
  leaderboard: (day?: string, limit = 100, country?: string | null, scope?: "following") =>
    rpc<LeaderboardRow[]>("get_leaderboard", {
      p_day: day ?? null,
      p_limit: limit,
      ...(country ? { p_country: country } : {}),
      ...(scope ? { p_scope: scope } : {}),
    }),
  periodLeaderboard: (period: Period, limit = 100, country?: string | null, scope?: "following") =>
    rpc<PeriodRow[]>("get_period_leaderboard", {
      p_period: period,
      p_limit: limit,
      ...(country ? { p_country: country } : {}),
      ...(scope ? { p_scope: scope } : {}),
    }),
  /** Owner-only numbers; throws with code 42501 for everyone else. */
  adminOverview: (days = 60) => rpc<AdminOverview>("admin_overview", { p_days: days }),
  /** Owner-only Noob Mode numbers. */
  adminLearn: (days = 90) => rpc<AdminLearn>("admin_learn", { p_days: days }),
  follow: (username: string) => rpc<null>("follow", { p_username: username }),
  unfollow: (username: string) => rpc<null>("unfollow", { p_username: username }),
  myFollowing: () => rpc<{ username: string; country: string | null }[]>("my_following"),
  streakLeaderboard: (limit = 100) => rpc<StreakRow[]>("get_streak_leaderboard", { p_limit: limit }),
  dayStats: (day?: string) => rpc<DayStats>("get_day_stats", day ? { p_day: day } : {}),
  // Noob Mode
  myLearnProgress: async () => {
    const { data } = await supabaseBrowser().auth.getSession();
    if (!data.session) return [];
    return rpc<LearnRow[]>("my_learn_progress");
  },
  /** Saves a finished level. A new level credits today's streak. Guests: the first two only. */
  completeLesson: async (lesson: string, stars: number) => {
    await ensureSession();
    return rpc<{ new: boolean; streak: number; lastPlayedDay: string | null }>("complete_lesson", {
      p_lesson: lesson,
      p_stars: stars,
    });
  },
  /** Merges levels done on this device into a signed-in account. Never touches the streak. */
  importLearnProgress: (items: { lesson: string; stars: number }[]) =>
    rpc<number>("import_learn_progress", { p_items: items }),
};

export type LearnRow = { lesson: string; stars: number; firstDoneAt: string; lastDoneAt: string };

export type AdminDay = {
  day: string;
  started: number;
  finished: number;
  solved_all: number;
  perfect: number;
  guest_runs: number;
  returning_players: number;
  median_ms: number | null;
  new_guests: number;
  new_accounts: number;
};

export type AdminOverview = {
  totals: {
    guests: number;
    accounts: number;
    usernames: number;
    players: number;
    started: number;
    finished: number;
    perfect: number;
    repeat_players: number;
    follows: number;
    first_run: string | null;
  };
  daily: AdminDay[];
  weekly: { week: string; started: number; finished: number; players: number }[];
  /** Per puzzle (0-5) over the same window. Missing from older servers. */
  puzzles?: { idx: number; opened: number; solved: number; revealed: number; hinted: number; missed: number; median_ms: number | null }[];
};

export type AdminLearn = {
  players: number;
  guests: number;
  accounts: number;
  recentPlayers: number;
  atGate: number;
  pastGate: number;
  finished: number;
  levels: { lesson: string; players: number; guests: number; avgStars: number | null; recent: number }[];
};
