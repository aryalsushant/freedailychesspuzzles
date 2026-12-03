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

test("switches between today, this week, all time and streaks", async ({ page }) => {
  await page.goto("/leaderboard");
  await expect(page.getByRole("heading", { level: 1, name: "Leaderboard" })).toBeVisible();

  const tabs = ["Today", "This week", "All time", "Streaks"] as const;
  for (const name of tabs) {
    const tab = page.getByRole("tab", { name });
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel", { name })).toBeVisible();
  }
});

test("filters the daily board by country", async ({ page }) => {
  await page.goto("/leaderboard");
  const select = page.getByLabel("Country");
  // Antarctica: a country nobody plays from, so the empty state is certain
  await select.selectOption("AQ");
  await expect(page.getByText("Nobody from Antarctica has finished this set yet.")).toBeVisible();

  await page.getByRole("button", { name: "Everyone" }).click();
  await expect(page.getByRole("button", { name: "Everyone" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/Nobody from Antarctica/)).toHaveCount(0);
});

test("renders a past day's permalink and 404s for a bad one", async ({ page }) => {
  await page.goto("/leaderboard/2026-12-01");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Leaderboard");
  await expect(page.getByText("Tuesday, December 1, 2026")).toBeVisible();

  const res = await page.goto("/leaderboard/2099-01-01");
  expect(res?.status()).toBe(404);
});
