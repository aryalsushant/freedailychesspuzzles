import { expect, test } from "@playwright/test";

// These specs read the live database. They must never write to it: no guest
// sign-ups, no runs.
const writes: string[] = [];
test.beforeEach(async ({ page }) => {
  writes.length = 0;
  await page.route(/supabase\.co\/(auth\/v1\/signup|rest\/v1\/rpc\/(open_puzzle|play_move|use_hint|reveal_solution|set_profile|follow))/, (route) => {
    writes.push(route.request().url());
    return route.abort();
  });
});
test.afterEach(() => {
  expect(writes, "writes to the live database").toEqual([]);
});

// Solve a whole past set by typing moves. Past sets are practice: the
// solution is public, so the test can read it from the same API the page uses.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const DAY = "2026-12-01";

type Puzzle = { setup: string; solution: string[] };

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem("fdcp:muted", "1");
  });
});

test("solves every puzzle of a past set and shows the results", async ({ page, request }) => {
  const res = await request.post(`${URL}/rest/v1/rpc/get_daily`, {
    headers: { apikey: KEY, "Content-Type": "application/json" },
    data: { p_day: DAY },
  });
  expect(res.ok()).toBeTruthy();
  const set: { number: number; puzzles: Puzzle[] } = await res.json();
  expect(set.puzzles).toHaveLength(6);

  await page.goto(`/puzzles/${DAY}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const input = page.getByLabel("Or type your move");
  for (const [i, p] of set.puzzles.entries()) {
    await expect(page.getByText(`Puzzle ${i + 1}/6`)).toBeVisible();
    // the solver plays the even indices of the solution; the opponent replies in between
    for (let k = 0; k < p.solution.length; k += 2) {
      await expect(input).toBeEnabled();
      await input.fill(p.solution[k]);
      await input.press("Enter");
    }
    await expect(page.getByText(/Solved/).first()).toBeVisible();
    const next = page.getByRole("button", { name: i < 5 ? "Next puzzle" : "See results" });
    await next.click();
  }

  await expect(page.locator("dd").filter({ hasText: /^6\/6$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Share" })).toBeVisible();
});

test("illegal typed input shows an error and reaches no one", async ({ page }) => {
  await page.goto(`/puzzles/${DAY}`);
  const input = page.getByLabel("Or type your move");
  await expect(input).toBeEnabled();
  await input.fill("nonsense");
  await input.press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "isn't a legal move" })).toBeVisible();
});

test("today's set hides the Lichess ids and positions", async ({ request }) => {
  const res = await request.post(`${URL}/rest/v1/rpc/get_daily`, {
    headers: { apikey: KEY, "Content-Type": "application/json" },
    data: {},
  });
  const set: { puzzles: { id: string; solution: unknown; fen: unknown; setup: unknown }[] } = await res.json();
  for (const p of set.puzzles) {
    expect(p.id).toMatch(/^today-/);
    expect(p.solution ?? null).toBeNull();
    // positions arrive only when the puzzle is opened, so nobody studies them before Start
    expect(p.fen ?? null).toBeNull();
    expect(p.setup ?? null).toBeNull();
  }
});
