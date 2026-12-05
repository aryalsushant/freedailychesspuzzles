import { expect, test } from "@playwright/test";
import { LESSONS } from "../src/lib/learn/curriculum";
import { calls, failOnLiveRequests, next, setup, tapSquare } from "./learn-helpers";

// Noob Mode: the path, a full level played by clicking the board, saving the
// level (and the streak credit) through complete_lesson, and the sign-up step
// after the free levels. Supabase is mocked throughout.

failOnLiveRequests();

test("the Noob Mode tab opens the path", async ({ page }) => {
  await setup(page);
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  if (await page.getByRole("button", { name: "Open menu" }).isVisible()) {
    await page.getByRole("button", { name: "Open menu" }).click();
  }
  await nav.getByRole("link", { name: "Noob Mode" }).click();
  await expect(page).toHaveURL(/\/learn$/);
  await expect(page.getByRole("heading", { name: "Noob Mode" })).toBeVisible();
  await expect(page.getByRole("button", { name: "The board: start" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Taking turns: locked" })).toBeDisabled();
});

test("plays level 1 from the starting position and saves it", async ({ page }) => {
  await setup(page);
  await page.goto("/learn/board");
  await expect(page.getByText("This is chess")).toBeVisible();
  await next(page); // this is chess
  await next(page); // 64 squares

  // a wrong tap first, then the light corner
  await tapSquare(page, "a1");
  await tapSquare(page, "h1");
  await expect(page.getByText("Light on the right.")).toBeVisible();
  await next(page);
  await next(page); // 16 pieces

  for (const s of ["a2", "b2", "c2", "d2", "e2", "f2", "g2", "h2"]) await tapSquare(page, s);
  await next(page);
  for (const group of [["a1", "h1"], ["b1", "g1"], ["c1", "f1"], ["d1"], ["e1"]]) {
    for (const s of group) await tapSquare(page, s);
    await next(page);
  }

  await page.getByRole("button", { name: /A knight/ }).click();
  await next(page);
  await page.getByRole("button", { name: /The queen/ }).click();
  await next(page);
  await next(page); // how you win

  await tapSquare(page, "e2");
  await tapSquare(page, "e4");
  await expect(page.getByText("That's your first move.")).toBeVisible();
  await next(page);

  await expect(page.getByRole("heading", { name: "Level done" })).toBeVisible();
  await expect(page.getByLabel("2 of 3 stars")).toBeVisible(); // one wrong tap
  await expect(page.getByText("5-day streak")).toBeVisible();
  const saved = calls.find((c) => c.fn === "complete_lesson");
  expect(saved?.body).toEqual({ p_lesson: "board", p_stars: 2 });

  await page.getByRole("link", { name: "Next: Taking turns" }).click();
  await expect(page).toHaveURL(/\/learn\/turns$/);
});

test("guests are asked for an account after two levels", async ({ page }) => {
  await setup(page, { local: ["board", "turns"] });
  await page.goto("/learn");
  await expect(page.getByText("2/28")).toBeVisible();
  await page.getByRole("button", { name: "Pawns: needs an account" }).click();
  const dialog = page.getByRole("dialog", { name: "Save your progress" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("tab", { name: "Create account" })).toBeVisible();
  await dialog.getByRole("button", { name: "Not now" }).click();
  await expect(dialog).toBeHidden();

  await page.goto("/learn/pawn");
  await expect(page.getByRole("heading", { name: "Save your progress" })).toBeVisible();
});

test("an account picks up its saved levels and plays on", async ({ page }) => {
  await setup(page, { account: true, learn: ["board", "turns"] });
  await page.goto("/learn");
  await expect(page.getByText("2/28")).toBeVisible();
  await page.getByRole("button", { name: "Continue: Pawns" }).click();
  await expect(page).toHaveURL(/\/learn\/pawn$/);
  await expect(page.getByText("A pawn moves straight forward")).toBeVisible();
});

test("a locked level can't be opened by its address", async ({ page }) => {
  await setup(page, { account: true });
  await page.goto("/learn/castling");
  await expect(page.getByRole("heading", { name: "Locked" })).toBeVisible();
});

test("cheat sheet lists every piece and rule", async ({ page }) => {
  await setup(page);
  await page.goto("/learn");
  await page.getByRole("main").getByRole("link", { name: "Cheat sheet" }).click();
  await expect(page.getByRole("heading", { name: "Chess cheat sheet" })).toBeVisible();
  for (const name of ["Pawn", "Knight", "Bishop", "Rook", "Queen", "King", "Castling", "En passant", "Stalemate"])
    await expect(page.getByRole("heading", { name: new RegExp(`^${name}`) }).first()).toBeVisible();
  await expect(page.getByRole("img", { name: "Knight moves" })).toBeVisible();
});

test("level 1 can be played with the keyboard alone", async ({ page }) => {
  await setup(page);
  await page.goto("/learn/board");
  await next(page);
  await next(page);

  const typeSquare = async (s: string) => {
    const box = page.getByLabel("Type a square");
    if (!(await box.isVisible())) await page.getByText("Use the keyboard").click();
    await box.fill(s);
    await box.press("Enter");
  };
  await typeSquare("z9");
  await expect(page.getByRole("alert").filter({ hasText: "Type a square like e4" })).toBeVisible();
  await typeSquare("h1");
  await expect(page.getByText("Light on the right.")).toBeVisible();
  await next(page);
  await next(page);
  for (const s of ["a2", "b2", "c2", "d2", "e2", "f2", "g2", "h2"]) await typeSquare(s);
  await next(page);
  for (const group of [["a1", "h1"], ["b1", "g1"], ["c1", "f1"], ["d1"], ["e1"]]) {
    for (const s of group) await typeSquare(s);
    await next(page);
  }
  await page.keyboard.press("1"); // A knight
  await next(page);
  await page.keyboard.press("2"); // The queen
  await next(page);
  await next(page);

  await page.getByText("Use the keyboard").click();
  const move = page.getByLabel("Type a move");
  await move.fill("e4");
  await move.press("Enter");
  await expect(page.getByText("That's your first move.")).toBeVisible();
  await next(page);
  await expect(page.getByRole("heading", { name: "Level done" })).toBeVisible();
  await expect(page.getByLabel("3 of 3 stars")).toBeVisible(); // a typo isn't a mistake
  await expect(page.getByRole("button", { name: "Share" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Next: Taking turns" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/learn\/turns$/);
});

test("a stuck star step starts over, then shows the way", async ({ page }) => {
  await setup(page, { account: true, learn: ["board", "turns"] });
  await page.goto("/learn/pawn");
  await next(page); // how pawns move
  await tapSquare(page, "e2");
  await tapSquare(page, "e4");
  await next(page);
  await next(page); // blocked pawns
  await tapSquare(page, "d2");
  await tapSquare(page, "d4");
  await next(page);
  await next(page); // taking
  await tapSquare(page, "e4");
  await tapSquare(page, "d5");
  await next(page);
  const tap = LESSONS.find((l) => l.id === "pawn")!.steps[6];
  if (tap.kind !== "tap") throw new Error("expected the tap step");
  for (const sq of tap.answer) await tapSquare(page, sq);
  await next(page);

  // d2-d3 leaves the pawn with no move at all: the step starts over
  await expect(page.getByText("Take all three black pawns")).toBeVisible();
  await tapSquare(page, "d2");
  await tapSquare(page, "d3");
  await expect(page.getByText("You can't get them all from here.")).toBeVisible();
  await tapSquare(page, "d2");
  await tapSquare(page, "d3");
  await expect(page.getByText("The arrow shows a shortest way.")).toBeVisible();
  for (const [f, t] of [["d2", "e3"], ["e3", "d4"], ["d4", "c5"]]) {
    await tapSquare(page, f);
    await tapSquare(page, t);
  }
  await expect(page.getByRole("button", { name: /^(Continue|Finish)$/ })).toBeVisible();
});

test("the path opens at the next level", async ({ page }) => {
  const done = LESSONS.slice(0, 12).map((l) => l.id);
  await setup(page, { account: true, learn: done });
  await page.goto("/learn");
  const node = page.getByRole("button", { name: `${LESSONS[12].title}: start` });
  await expect(node).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(400);
});

test("leaving mid-level asks first", async ({ page }) => {
  await setup(page);
  await page.goto("/learn/board");
  await next(page);
  await next(page);
  await page.getByRole("link", { name: "Leave the level" }).click();
  const dialog = page.getByRole("dialog", { name: "Leave the level?" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Keep going" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/learn\/board$/);
  await page.getByRole("link", { name: "Leave the level" }).click();
  await dialog.getByRole("link", { name: "Leave" }).click();
  await expect(page).toHaveURL(/\/learn$/);
});

test("the path suggests a level to replay for stars", async ({ page }) => {
  await setup(page, { account: true, learn: ["board", "turns", "pawn"], learnStars: { turns: 2, pawn: 1 } });
  await page.goto("/learn");
  await expect(page.getByText("2 levels are short of 3 stars.")).toBeVisible();
  await page.getByRole("link", { name: "Replay Pawns" }).click();
  await expect(page).toHaveURL(/\/learn\/pawn$/);
});
