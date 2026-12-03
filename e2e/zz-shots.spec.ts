import { test } from "@playwright/test";
import { mockSupabase } from "./mock-supabase";

// Visual check only (not run in CI): screenshots of the main screens.
const dir = "e2e/.shots";
test.skip(!process.env.SHOTS, "visual check");

test("screens", async ({ page }, info) => {
  const tag = info.project.name;
  const unmocked: string[] = [];
  await mockSupabase(page, unmocked, { run: "none" });
  await page.goto("/");
  await page.screenshot({ path: `${dir}/${tag}-home.png`, fullPage: true });
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${dir}/${tag}-play.png`, fullPage: true });
});

test("results", async ({ page }, info) => {
  const tag = info.project.name;
  const unmocked: string[] = [];
  await mockSupabase(page, unmocked);
  await page.goto("/");
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${dir}/${tag}-results-popup.png` });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${dir}/${tag}-results.png`, fullPage: true });
});

for (const path of ["/how-to-play", "/puzzles", "/leaderboard", "/account", "/faq", "/puzzles/2026-12-01", "/themes", "/themes/fork", "/stats", "/nope"]) {
  test(`page ${path}`, async ({ page }, info) => {
    const unmocked: string[] = [];
    await mockSupabase(page, unmocked);
    await page.goto(path);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${dir}/${info.project.name}-${path.replace(/\W+/g, "_")}.png`, fullPage: true });
  });
}

test("dark results", async ({ page }, info) => {
  const unmocked: string[] = [];
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await mockSupabase(page, unmocked);
  await page.goto("/");
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${dir}/${info.project.name}-dark-popup.png` });
  await page.keyboard.press("Escape");
  await page.screenshot({ path: `${dir}/${info.project.name}-dark-results.png`, fullPage: true });
});
