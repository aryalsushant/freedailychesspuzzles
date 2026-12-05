import { expect, test, type Page } from "@playwright/test";
import { mockSupabase, type MockOptions } from "./mock-supabase";
import { LESSONS } from "../src/lib/learn/curriculum";

// Noob Mode: the path, a full level played by clicking the board, saving the
// level (and the streak credit) through complete_lesson, and the sign-up step
// after the free levels. Supabase is mocked throughout.

let unmocked: string[] = [];
let calls: NonNullable<MockOptions["calls"]> = [];

async function setup(page: Page, opts: MockOptions & { local?: string[] } = {}) {
  unmocked = [];
  calls = [];
  const local = opts.local ?? [];
  await page.addInitScript((done) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.clear();
    localStorage.setItem("fdcp:muted", "1");
    if (done.length) {
      const at = new Date().toISOString();
      localStorage.setItem(
        "fdcp:learn:v1",
        JSON.stringify({ owner: null, account: false, done: Object.fromEntries(done.map((id) => [id, { stars: 3, at }])) }),
      );
    }
  }, local);
  await mockSupabase(page, unmocked, { run: "none", ...opts, calls });
}

test.afterEach(() => {
  expect(unmocked, "requests that reached the live database").toEqual([]);
});

/** Clicks the centre of a square on the (white-side-down) lesson board. */
async function tapSquare(page: Page, sq: string) {
  const board = page.getByRole("application", { name: "Chess board" });
  const box = (await board.boundingBox())!;
  const file = sq.charCodeAt(0) - 97;
  const rank = Number(sq[1]);
  await page.mouse.click(box.x + ((file + 0.5) * box.width) / 8, box.y + ((8 - rank + 0.5) * box.height) / 8);
}

async function next(page: Page) {
  await page.getByRole("button", { name: /^(Continue|Finish)$/ }).click();
}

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

test("plays the computer, takes a move back and starts over", async ({ page }) => {
  await setup(page);
  await page.goto("/learn");
  await page.getByRole("link", { name: "Play the computer" }).first().click();
  await expect(page).toHaveURL(/\/learn\/play$/);
  await page.getByRole("button", { name: /^Beginner/ }).click();
  await page.getByRole("button", { name: "White", exact: true }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("status")).toContainText("Your move");
  await tapSquare(page, "e2");
  await tapSquare(page, "e4");
  await expect(page.getByText("e4", { exact: true })).toBeVisible();
  // the computer answers, then it's our move again
  await expect(page.getByRole("status")).toContainText("Your move");
  await page.getByRole("button", { name: "Take back" }).click();
  await expect(page.getByText("Moves show up here.")).toBeVisible();
  await page.getByRole("button", { name: "New game" }).click();
  await expect(page.getByRole("heading", { name: "Play the computer" })).toBeVisible();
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

test("a practice game survives a reload", async ({ page }) => {
  await setup(page);
  await page.goto("/learn/play");
  await page.getByRole("button", { name: "White", exact: true }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await tapSquare(page, "d2");
  await tapSquare(page, "d4");
  await expect(page.getByRole("status")).toContainText("Your move");
  await page.reload();
  await page.getByRole("button", { name: /Carry on your game/ }).click();
  await expect(page.getByText("d4", { exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Your move");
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

test("the practice game shows who is up material", async ({ page }) => {
  await setup(page);
  await page.addInitScript(() => {
    // White to move after winning Black's queen (and giving up a knight)
    const fen = "rnb1kbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/R1BQKBNR w KQkq - 0 3";
    localStorage.setItem(
      "fdcp:practice:v1",
      JSON.stringify({ me: "w", level: "random", history: [{ fen, san: "e5", from: "e7", to: "e5" }] }),
    );
  });
  await page.goto("/learn/play");
  await page.getByRole("button", { name: /Carry on your game/ }).click();
  await expect(page.getByLabel("You: up 6 points")).toBeVisible();
  await expect(page.getByLabel("Computer: not ahead")).toBeVisible();
});

test("after a practice win it offers the next level, after a loss the one below", async ({ page }) => {
  await setup(page);
  await page.addInitScript(() => {
    if (sessionStorage.getItem("practice-seeded")) return;
    sessionStorage.setItem("practice-seeded", "1");
    const fen = "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4";
    localStorage.setItem(
      "fdcp:practice:v1",
      JSON.stringify({ me: "w", level: "random", history: [{ fen, san: "Nf6", from: "g8", to: "f6" }] }),
    );
  });
  await page.goto("/learn/play");
  await page.getByRole("button", { name: /Carry on your game/ }).click();
  await tapSquare(page, "h5");
  await tapSquare(page, "f7");
  await expect(page.getByRole("status")).toContainText("You won!");
  await page.getByRole("button", { name: "Next level: Easy" }).click();
  await expect(page.getByText("Easy · you are White")).toBeVisible();

  await tapSquare(page, "e2");
  await tapSquare(page, "e4");
  await expect(page.getByRole("status")).toContainText("Your move");
  await page.getByRole("button", { name: "Resign" }).click();
  await expect(page.getByRole("status")).toContainText("You lost.");
  await expect(page.getByRole("button", { name: "Try Beginner" })).toBeVisible();
});

test("resigning while the computer thinks stops its move", async ({ page }) => {
  await setup(page);
  await page.goto("/learn/play");
  await page.getByRole("button", { name: "White", exact: true }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await tapSquare(page, "e2");
  await tapSquare(page, "e4");
  await page.getByRole("button", { name: "Resign" }).click();
  await expect(page.getByRole("status")).toContainText("You resigned.");
  await page.waitForTimeout(800); // longer than the computer's thinking delay
  const moves = page.locator("ol.font-mono li");
  await expect(moves).toHaveCount(1);
  await expect(moves.first()).toHaveText(/1\.\s*e4\s*$/);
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

test("a finished practice game can be replayed", async ({ page }) => {
  await setup(page);
  await page.goto("/learn/play");
  await page.getByRole("button", { name: "White", exact: true }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await tapSquare(page, "e2");
  await tapSquare(page, "e4");
  await expect(page.locator("ol.font-mono li").first()).toHaveText(/1\.\s*e4\s*\S+/); // the computer replied
  await page.getByRole("button", { name: "Resign" }).click();

  const replay = page.getByRole("group", { name: "Replay the game" });
  await expect(replay).toContainText("2/2");
  await expect(replay.getByRole("button", { name: "Next move" })).toBeDisabled();
  await page.keyboard.press("ArrowLeft");
  await expect(replay).toContainText("1/2");
  await replay.getByRole("button", { name: "First position" }).click();
  await expect(replay).toContainText("0/2");
  await page.keyboard.press("End");
  await expect(replay).toContainText("2/2");
  const e4 = page.locator("ol.font-mono").getByRole("button", { name: "e4" });
  await e4.click();
  await expect(e4).toHaveAttribute("aria-current", "step");
  await expect(replay).toContainText("1/2");

  await page.getByRole("button", { name: "Play again" }).click();
  await expect(replay).toBeHidden();
});

test("the path suggests a level to replay for stars", async ({ page }) => {
  await setup(page, { account: true, learn: ["board", "turns", "pawn"], learnStars: { turns: 2, pawn: 1 } });
  await page.goto("/learn");
  await expect(page.getByText("2 levels are short of 3 stars.")).toBeVisible();
  await page.getByRole("link", { name: "Replay Pawns" }).click();
  await expect(page).toHaveURL(/\/learn\/pawn$/);
});
test("the computer's move is read out in words", async ({ page }) => {
  await setup(page);
  await page.goto("/learn/play");
  await page.getByRole("button", { name: "White", exact: true }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await tapSquare(page, "e2");
  await tapSquare(page, "e4");
  await expect(page.getByRole("status")).toContainText(/Computer played (\w+ )?(pawn|knight) (takes|to) [a-h][1-8]\. ?Your move/);
});
