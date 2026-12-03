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
    // the sign-up popup has its own test below
    if (!sessionStorage.getItem("want-popup")) {
      localStorage.setItem(`fdcp:signup-popup:${new Date().toISOString().slice(0, 10)}`, "1");
    }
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
  await expect(page.getByText("3 players today")).toBeVisible();
  await expect(page.getByRole("link", { name: "#7 this week" })).toBeVisible();

  const friends = page.locator(".panel", { has: page.getByRole("heading", { name: "Following" }) });
  await expect(friends).toBeVisible();
  await expect(friends.getByText("pal_one")).toBeVisible();
  await expect(friends.getByRole("link", { name: "Manage" })).toHaveAttribute("href", "/account");

  const fastest = page.locator(".panel", { has: page.getByRole("heading", { name: "Top 5 today" }) });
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
  await expect(page.getByRole("heading", { name: "Top 5 today" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Following" })).toHaveCount(0);
});

test("asks a guest who finished to sign up, once a day", async ({ page }) => {
  // init scripts run in order, so the flag only takes effect from the second load
  await page.addInitScript(() => sessionStorage.setItem("want-popup", "1"));
  await page.goto("/");
  await page.reload();
  // the mock ranks this guest #2 today
  const dialog = page.getByRole("dialog", { name: "#2 today" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("6/6")).toBeVisible();
  await expect(dialog.getByText("on the leaderboard as Anonymous")).toBeVisible();
  await expect(dialog.getByRole("tab", { name: "Create account" })).toBeVisible();
  await expect(dialog.getByLabel("Email")).toBeVisible();

  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
  // the results stay usable underneath
  await expect(page.getByRole("button", { name: "Share" })).toBeVisible();
  await expect(page.getByText("today as Anonymous. Sign up to claim it.")).toBeVisible();
  const seen = await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("fdcp:signup-popup:")));
  expect(seen).toBe(true);
});

test("guests on today's board show as Anonymous, without a follow button", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("want-popup", "1"));
  await page.route("**/rest/v1/rpc/get_leaderboard", (route) => {
    const body = (route.request().postDataJSON() ?? {}) as Record<string, unknown>;
    const rows = body.p_scope === "following" ? [] : [row(1, "speedy", 150_000), { ...row(2, "x", 200_000), username: null, country: null }];
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(rows) });
  });
  await page.goto("/");
  const top = page.locator(".panel", { has: page.getByRole("heading", { name: "Top 5 today" }) });
  await expect(top.getByText("Anonymous")).toBeVisible();
  await expect(top.getByText("speedy")).toBeVisible();
});
