import { expect, test } from "@playwright/test";
import { mockSupabase } from "./mock-supabase";

const unmocked: string[] = [];

test.beforeEach(async ({ page }) => {
  unmocked.length = 0;
  await mockSupabase(page, unmocked, { account: true });
});

test.afterEach(() => {
  expect(unmocked, "requests that reached the live database").toEqual([]);
});

test("shows your weekly and all-time rank", async ({ page }) => {
  await page.goto("/stats");
  const rankings = page.locator("section", { has: page.getByRole("heading", { name: "Rankings" }) });
  await expect(rankings.getByText("#7")).toBeVisible();
  await expect(rankings.getByText("#42")).toBeVisible();
  await expect(rankings.getByText("17 solved over 3 days, 12:40 total")).toBeVisible();
  await expect(rankings.getByText(/5\.0 solved a day/)).toBeVisible();
});

test("a visitor with no games is pointed to Noob Mode", async ({ browser }) => {
  const page = await browser.newPage();
  const none: string[] = [];
  await mockSupabase(page, none, { run: "none" });
  await page.goto("/stats");
  await expect(page.getByText("No games yet")).toBeVisible();
  await page.getByRole("link", { name: "Start with Noob Mode" }).click();
  await expect(page).toHaveURL(/\/learn$/);
  expect(none).toEqual([]);
  await page.close();
});

test("shows Noob Mode progress for players who started it", async ({ browser }) => {
  const page = await browser.newPage();
  const none: string[] = [];
  await mockSupabase(page, none, { account: true, learn: ["board", "turns", "pawn"] });
  await page.goto("/stats");
  const card = page.locator("section", { has: page.getByRole("heading", { name: "Noob Mode" }) });
  await expect(card.getByText("3/28")).toBeVisible();
  await expect(card.getByText("9/84")).toBeVisible();
  await card.getByRole("link", { name: "Next level: Knights" }).click();
  await expect(page).toHaveURL(/\/learn\/knight$/);
  expect(none).toEqual([]);
  await page.close();
});
