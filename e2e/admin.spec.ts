import { expect, test } from "@playwright/test";
import { mockSupabase } from "./mock-supabase";

const unmocked: string[] = [];

test.afterEach(() => {
  expect(unmocked, "requests that reached the live database").toEqual([]);
});

test("owner sees players by period", async ({ page }) => {
  await mockSupabase(page, unmocked, { account: true, admin: true });
  await page.goto("/admin");
  const today = page.getByRole("row", { name: /^Today/ });
  await expect(today).toContainText("86");
  await expect(today).toContainText("115");
  await expect(page.getByRole("row", { name: /^All time/ })).toContainText("127");
  await expect(page.getByText("Unique players")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where players stop" })).toBeVisible();
  await expect(page.getByText("49 (50%)")).toBeVisible();
});

test("owner sees how far players get in Noob Mode", async ({ page }) => {
  await mockSupabase(page, unmocked, { account: true, admin: true });
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Noob Mode" })).toBeVisible();
  await expect(page.getByText("Guests at sign-up")).toBeVisible();
  await expect(page.getByText("16 (40%)")).toBeVisible(); // level 3, after the account step
});

test("other accounts are turned away", async ({ page }) => {
  await mockSupabase(page, unmocked, { account: true });
  await page.goto("/admin");
  await expect(page.getByText("This account isn't on the owner list.")).toBeVisible();
});

test("guests are asked to sign in", async ({ page }) => {
  await mockSupabase(page, unmocked);
  await page.goto("/admin");
  await expect(page.getByText("Owner only. Sign in first.")).toBeVisible();
});
