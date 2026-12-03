import { expect, test } from "@playwright/test";
import { mockSupabase } from "./mock-supabase";

// A fresh visitor sees today's board covered; nothing is opened (so the
// server clock doesn't start) until they press Play.

let unmocked: string[] = [];
let opened: number[] = [];

test.beforeEach(async ({ page }) => {
  unmocked = [];
  opened = [];
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem("fdcp:muted", "1");
  });
  page.on("request", (r) => {
    if (r.url().includes("/rpc/open_puzzle") && r.method() === "POST") opened.push(Date.now());
  });
  await mockSupabase(page, unmocked, { run: "none" });
});

test.afterEach(() => {
  expect(unmocked, "requests that reached the live database").toEqual([]);
});

test("waits for Play before opening the first puzzle", async ({ page }) => {
  await page.goto("/");
  const start = page.getByRole("button", { name: "Play", exact: true });
  await expect(start).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Daily Chess Puzzles" })).toBeVisible();
  await page.waitForTimeout(1500);
  expect(opened, "open_puzzle before Play").toHaveLength(0);

  await start.click();
  await expect(start).toHaveCount(0);
  await expect.poll(() => opened.length).toBeGreaterThan(0);
  await expect(page.getByText("Your turn.")).toBeVisible();
});
