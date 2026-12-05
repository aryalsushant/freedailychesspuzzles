import { expect, test } from "@playwright/test";
import { failOnLiveRequests, setup, tapSquare } from "./learn-helpers";

// The practice game at /learn/play: playing the computer, take-backs, resume
// after a reload, the material count, level nudges, resigning and the replay.

failOnLiveRequests();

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

test("the computer's move is read out in words", async ({ page }) => {
  await setup(page);
  await page.goto("/learn/play");
  await page.getByRole("button", { name: "White", exact: true }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await tapSquare(page, "e2");
  await tapSquare(page, "e4");
  await expect(page.getByRole("status")).toContainText(/Computer played (\w+ )?(pawn|knight) (takes|to) [a-h][1-8]\. ?Your move/);
});
