import { expect, test, type Page, type Route } from "@playwright/test";

// Today's results screen, with every browser request to Supabase mocked: the
// guest sign-in, the finished run and the boards. Nothing touches the live
// database, so no player or run lands in today's public stats. Only today's
// set itself is real, because the server renders it into the page.

const USER_ID = "00000000-0000-4000-8000-000000000001";
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = () => Math.floor(Date.now() / 1000) + 3600;
const token = () =>
  `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: USER_ID, role: "authenticated", aud: "authenticated", exp: exp(), is_anonymous: true })}.sig`;
const user = { id: USER_ID, aud: "authenticated", role: "authenticated", is_anonymous: true, app_metadata: {}, user_metadata: {} };

const row = (rank: number, username: string, ms: number, extra: object = {}) => ({
  rank, username, country: "NP", total_ms: ms, solved: 6, mistakes: 0, hints: 0, streak: 2, is_me: false, following: false, ...extra,
});

function finished(idx: number, now: string) {
  return {
    idx, ply: 2, played: [], mistakes: idx === 2 ? 1 : 0, hints: 0, revealed: false, finished: true,
    openedAt: now, elapsedMs: 20_000 + idx * 5_000, penaltyMs: idx === 2 ? 10_000 : 0, solution: [], themes: [], serverNow: now,
  };
}

async function mockSupabase(page: Page, unmocked: string[]) {
  // Registered first, so it only sees requests none of the routes below handle.
  await page.route(/supabase\.co\//, (route) => {
    unmocked.push(route.request().url());
    return route.abort();
  });
  const json = (route: Route, body: unknown) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

  await page.route("**/auth/v1/signup**", (route) =>
    json(route, { access_token: token(), token_type: "bearer", expires_in: 3600, expires_at: exp(), refresh_token: "mock-refresh", user }),
  );
  await page.route("**/auth/v1/user**", (route) => json(route, user));
  await page.route("**/auth/v1/token**", (route) =>
    json(route, { access_token: token(), token_type: "bearer", expires_in: 3600, expires_at: exp(), refresh_token: "mock-refresh", user }),
  );

  await page.route("**/rest/v1/rpc/**", (route) => {
    const fn = new URL(route.request().url()).pathname.split("/").pop();
    const body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>;
    const now = new Date().toISOString();
    const day = now.slice(0, 10);
    switch (fn) {
      case "my_run":
        return json(route, {
          day, startedAt: now, finishedAt: now, totalMs: 245_000, solved: 6, mistakes: 1, hints: 0,
          puzzles: [0, 1, 2, 3, 4, 5].map((i) => finished(i, now)),
        });
      case "open_puzzle":
        return json(route, finished(Number(body.p_idx ?? 0), now));
      case "my_profile":
        return json(route, {
          id: USER_ID, username: null, country: null, streak: 4, bestStreak: 4, freezes: 0, lastPlayedDay: day,
          daysPlayed: 4, puzzlesSolved: 20, isAnonymous: true, email: null,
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
      default:
        return json(route, null);
    }
  });
}

let unmocked: string[] = [];

test.beforeEach(async ({ page, context }) => {
  unmocked = [];
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem("fdcp:muted", "1");
    // always take the copy path, so the test can read what was shared
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
  });
  await mockSupabase(page, unmocked);
});

test.afterEach(() => {
  expect(unmocked, "requests that reached the live database").toEqual([]);
});

test("shows today's results with the boards and a shareable result", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByText("6 / 6")).toBeVisible();
  await expect(page.getByText("Rank today")).toBeVisible();

  const friends = page.locator(".card", { has: page.getByRole("heading", { name: "Among people you follow" }) });
  await expect(friends).toBeVisible();
  await expect(friends.getByText("pal_one")).toBeVisible();
  await expect(friends.getByRole("link", { name: "Manage" })).toHaveAttribute("href", "/account");

  const fastest = page.locator(".card", { has: page.getByRole("heading", { name: "Fastest today" }) });
  await expect(fastest.getByText("speedy")).toBeVisible();

  await page.getByRole("button", { name: "Share your result" }).click();
  await expect(page.getByRole("button", { name: /Copied/ })).toBeVisible();
  const shared = await page.evaluate(() => navigator.clipboard.readText());
  expect(shared).toContain("freedailychesspuzzles.com/s/");
});

test("hides the following card when you follow nobody", async ({ page }) => {
  await page.route("**/rest/v1/rpc/get_leaderboard", (route) => {
    const body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>;
    const rows = body.p_scope === "following" ? [] : [row(1, "speedy", 150_000)];
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(rows) });
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Fastest today" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Among people you follow" })).toHaveCount(0);
});
