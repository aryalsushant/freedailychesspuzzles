import { test } from "@playwright/test";
import { mockSupabase } from "./mock-supabase";

// Screenshots for the README (not run in CI): README_SHOTS=1 npx playwright test zz-readme-shots
// Supabase is mocked, so the numbers on screen are test data.
const dir = "docs/screenshots";
test.skip(!process.env.README_SHOTS, "README screenshots");

const shot = (page: import("@playwright/test").Page, name: string, tag: string) =>
  page.screenshot({ path: `${dir}/${tag}-${name}.jpg`, type: "jpeg", quality: 82 });

test("readme", async ({ page }, info) => {
  const tag = info.project.name;
  const unmocked: string[] = [];
  await page.addInitScript(() => localStorage.setItem("fdcp:muted", "1"));

  await mockSupabase(page, unmocked, { run: "none" });
  await page.goto("/");
  await page.waitForTimeout(800);
  await shot(page, "start", tag);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.waitForTimeout(1500);
  await shot(page, "puzzle", tag);

  await page.goto("/learn");
  await page.waitForTimeout(800);
  await shot(page, "learn", tag);
  await page.goto("/learn/board");
  await page.waitForTimeout(800);
  await shot(page, "lesson", tag);

  await page.goto("/learn/cheat-sheet");
  await page.waitForTimeout(600);
  await shot(page, "cheat-sheet", tag);
});

test("readme signed in", async ({ page }, info) => {
  const tag = info.project.name;
  const unmocked: string[] = [];
  await page.addInitScript(() => localStorage.setItem("fdcp:muted", "1"));
  await mockSupabase(page, unmocked, { account: true });
  await page.goto("/");
  await page.waitForTimeout(2500);
  await shot(page, "results", tag);
  await page.goto("/leaderboard");
  await page.waitForTimeout(1200);
  await shot(page, "leaderboard", tag);
  await page.goto("/stats");
  await page.waitForTimeout(1200);
  await shot(page, "stats", tag);
});
