import { expect, test } from "@playwright/test";
import { mockSupabase, row } from "./mock-supabase";

// Today's results screen with every Supabase request mocked (see mock-supabase.ts).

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

  await expect(page.locator("dd").filter({ hasText: /^6\/6$/ })).toBeVisible();
  await expect(page.getByText(/Rank today out of/)).toBeVisible();
  await expect(page.getByRole("link", { name: "#7 this week" })).toBeVisible();

  const friends = page.locator(".card", { has: page.getByRole("heading", { name: "People you follow" }) });
  await expect(friends).toBeVisible();
  await expect(friends.getByText("pal_one")).toBeVisible();
  await expect(friends.getByRole("link", { name: "Manage" })).toHaveAttribute("href", "/account");

  const fastest = page.locator(".card", { has: page.getByRole("heading", { name: "Fastest today" }) });
  await expect(fastest.getByText("speedy")).toBeVisible();

  await page.getByRole("button", { name: "Share" }).click();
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
  await expect(page.getByRole("heading", { name: "People you follow" })).toHaveCount(0);
});
