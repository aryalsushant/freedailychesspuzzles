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
