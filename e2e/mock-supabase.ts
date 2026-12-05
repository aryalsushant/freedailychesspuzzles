import type { Page, Route } from "@playwright/test";

// Mocks every browser request to Supabase (guest sign-in, RPCs), so e2e tests
// never create users or runs on the live project. Today's set itself is real,
// because the server renders it into the page.

const USER_ID = "00000000-0000-4000-8000-000000000001";
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = () => Math.floor(Date.now() / 1000) + 3600;
const token = (anon: boolean) =>
  `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: USER_ID, role: "authenticated", aud: "authenticated", exp: exp(), is_anonymous: anon })}.sig`;
const userOf = (anon: boolean) => ({
  id: USER_ID, aud: "authenticated", role: "authenticated", is_anonymous: anon, email: anon ? undefined : "me@example.com",
  app_metadata: {}, user_metadata: {},
});

export const row = (rank: number, username: string, ms: number, extra: object = {}) => ({
  rank, username, country: "NP", total_ms: ms, solved: 6, mistakes: 0, hints: 0, streak: 2, is_me: false, following: false, ...extra,
});

function finished(idx: number, now: string) {
  return {
    // A fixed puzzle, since today's real ones are only sent by open_puzzle:
    // 1.e4 e5 2.Qh5 Nc6 3.Bc4, Black blunders with Nf6 and White mates on f7.
    fen: "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3", setup: "g8f6",
    idx, ply: 2, played: [], mistakes: idx === 2 ? 1 : 0, hints: 0, revealed: false, finished: true,
    openedAt: now, elapsedMs: 20_000 + idx * 5_000, penaltyMs: idx === 2 ? 10_000 : 0, solution: [], themes: [], serverNow: now,
  };
}

/** run: today's progress. account: a signed-in player with a username instead of a guest. */
export type MockOptions = {
  run?: "finished" | "none";
  account?: boolean;
  admin?: boolean;
  /** Noob Mode levels already saved on the server. */
  learn?: string[];
  /** Stars for some of those levels (3 otherwise). */
  learnStars?: Record<string, number>;
  /** Every RPC call is pushed here, for tests that check what was saved. */
  calls?: { fn: string; body: Record<string, unknown> }[];
};

export async function mockSupabase(page: Page, unmocked: string[], opts: MockOptions = {}) {
  // Registered first, so it only sees requests none of the routes below handle.
  await page.route(/supabase\.co\//, (route) => {
    unmocked.push(route.request().url());
    return route.abort();
  });
  const anon = !opts.account;
  const user = userOf(anon);
  const session = () => ({ access_token: token(anon), token_type: "bearer", expires_in: 3600, expires_at: exp(), refresh_token: "mock-refresh", user });
  const json = (route: Route, body: unknown) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

  await page.route("**/auth/v1/signup**", (route) => json(route, session()));
  await page.route("**/auth/v1/user**", (route) => json(route, user));
  await page.route("**/auth/v1/token**", (route) => json(route, session()));
  // A stored session: a signed-in player, or a guest coming back to a run they started.
  // A first-time guest has none until they press Play.
  if (opts.account || opts.run !== "none") {
    // the key is supabase-js's default for this project
    const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://mock.supabase.co").hostname.split(".")[0];
    await page.addInitScript(
      ([key, value]) => localStorage.setItem(key, value),
      [`sb-${ref}-auth-token`, JSON.stringify(session())] as const,
    );
  }

  await page.route("**/rest/v1/rpc/**", (route) => {
    const fn = new URL(route.request().url()).pathname.split("/").pop();
    const body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>;
    const now = new Date().toISOString();
    const day = now.slice(0, 10);
    opts.calls?.push({ fn: fn ?? "", body });
    switch (fn) {
      case "my_learn_progress":
        return json(route, (opts.learn ?? []).map((lesson) => ({ lesson, stars: opts.learnStars?.[lesson] ?? 3, firstDoneAt: now, lastDoneAt: now })));
      case "complete_lesson":
        return json(route, { new: true, streak: 5, lastPlayedDay: day });
      case "import_learn_progress":
        return json(route, 0);
      case "my_run":
        if (opts.run === "none") return json(route, null);
        return json(route, {
          day, startedAt: now, finishedAt: now, totalMs: 245_000, solved: 6, mistakes: 1, hints: 0,
          puzzles: [0, 1, 2, 3, 4, 5].map((i) => finished(i, now)),
        });
      case "open_puzzle":
        if (opts.run === "none") {
          return json(route, { ...finished(Number(body.p_idx ?? 0), now), ply: 1, finished: false, elapsedMs: null, solution: null });
        }
        return json(route, finished(Number(body.p_idx ?? 0), now));
      case "my_profile":
        return json(route, {
          id: USER_ID, username: anon ? null : "me_test", country: null, streak: 4, bestStreak: 4, freezes: 0, lastPlayedDay: day,
          daysPlayed: 4, puzzlesSolved: 20, isAnonymous: anon, email: anon ? null : "me@example.com",
        });
      case "my_standing":
        return json(route, { rank: 2, of: 3 });
      case "get_leaderboard":
        return json(
          route,
          body.p_scope === "following"
            ? [row(1, "pal_one", 200_000, { following: true }), row(2, "me_test", 245_000, { is_me: true })]
            : [row(1, "speedy", 150_000), row(2, "pal_one", 200_000, { following: true }), row(3, "slowpoke", 400_000)],
        );
      case "my_history":
        return json(route, [{ day, number: 186, solved: 6, total_ms: 245_000, mistakes: 1, hints: 0 }]);
      case "get_period_leaderboard": {
        const me = body.p_period === "week"
          ? { rank: 7, days: 3, solved: 17, total_ms: 760_000, avg_ms: 253_000, avg_solved: 5.67 }
          : { rank: 42, days: 4, solved: 20, total_ms: 990_000, avg_ms: 247_500, avg_solved: 5 };
        return json(route, [
          { rank: 1, username: "speedy", country: "NP", days: 3, solved: 18, total_ms: 500_000, avg_ms: 166_000, avg_solved: 6, streak: 9, is_me: false, following: false },
          { username: "me_test", country: null, streak: 4, is_me: true, following: false, ...me },
        ]);
      }
      case "admin_learn":
        if (!opts.admin)
          return route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ code: "42501", message: "not allowed" }) });
        return json(route, {
          players: 40, guests: 25, accounts: 15, recentPlayers: 40, atGate: 9, pastGate: 12, finished: 2,
          levels: ["board", "turns", "pawn"].map((lesson, i) => ({ lesson, players: 40 - i * 12, guests: 20 - i * 9, avgStars: 2.5, recent: 40 - i * 12 })),
        });
      case "admin_overview": {
        if (!opts.admin)
          return route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ code: "42501", message: "not allowed" }) });
        const zero = { started: 0, finished: 0, solved_all: 0, perfect: 0, guest_runs: 0, returning_players: 0, median_ms: null, new_guests: 0, new_accounts: 0 };
        const daily = Array.from({ length: 30 }, (_, i) => ({
          ...zero,
          day: new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10),
          ...(i === 0 ? { started: 86, finished: 40, solved_all: 30, guest_runs: 80, new_guests: 115, new_accounts: 3, median_ms: 245_000 } : {}),
          ...(i === 1 ? { started: 12, finished: 9, new_guests: 12 } : {}),
        }));
        return json(route, {
          totals: { guests: 127, accounts: 3, usernames: 2, players: 98, started: 98, finished: 49, perfect: 4, repeat_players: 6, follows: 1, first_run: daily[1].day },
          daily,
          weekly: [{ week: daily[0].day, started: 98, finished: 49, players: 92 }],
          puzzles: [98, 80, 66, 58, 51, 49].map((opened, idx) => ({ idx, opened, solved: opened - 3, revealed: 2, hinted: 5, missed: 20, median_ms: 20_000 + idx * 10_000 })),
        });
      }
      default:
        return json(route, null);
    }
  });
}
