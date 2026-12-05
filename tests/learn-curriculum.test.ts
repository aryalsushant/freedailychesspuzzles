import { describe, expect, it } from "vitest";
import type { Square } from "chess.js";
import { LESSONS, UNITS, FREE_LESSONS, isUnlocked, nextLesson } from "@/lib/learn/curriculum";
import { dests, load, play, playUci, squaresOf, turn } from "@/lib/learn/rules";
import { checkMove, starsMove, starsPar, starsStart, type StarsState } from "@/lib/learn/steps";
import type { MoveStep, StarsStep, Step } from "@/lib/learn/types";

const SQUARE = /^[a-h][1-8]$/;

/** Every legal (from, to) pair for the side to move. */
function allMoves(fen: string): [Square, Square][] {
  return [...dests(fen).entries()].flatMap(([from, tos]) => tos.map((to) => [from, to] as [Square, Square]));
}

/** Kings present and the side not to move in check would be an impossible position. */
function sideNotToMoveInCheck(fen: string): boolean {
  const c = load(fen);
  const other = c.turn() === "w" ? "b" : "w";
  const king = squaresOf(fen, other, "k")[0];
  return !!king && c.isAttacked(king, c.turn());
}

function solvable(step: MoveStep): boolean {
  const goal = step.goal;
  if (goal.type === "line") {
    let fen = step.fen;
    for (let i = 0; i < goal.moves.length; i++) {
      const p = playUci(fen, goal.moves[i]);
      if (!p) return false;
      if (i % 2 === 0 && !checkMove(goal, fen, p, i).ok) return false;
      fen = p.fen;
    }
    return true;
  }
  return allMoves(step.fen).some(([f, t]) => {
    const p = play(step.fen, f, t);
    return !!p && checkMove(goal, step.fen, p).ok;
  });
}

/** Breadth-first search over star states, within the move limit. */
function starsSolvable(step: StarsStep): boolean {
  const par = starsPar(step);
  let frontier: StarsState[] = [starsStart(step)];
  const seen = new Set<string>();
  for (let d = 0; d < par; d++) {
    const next: StarsState[] = [];
    for (const s of frontier) {
      for (const [f, t] of allMoves(s.fen)) {
        const n = starsMove(s, f, t, !!step.capture);
        if (!n) continue;
        if (!n.left.length) return true;
        const key = n.fen.split(" ")[0] + n.left.join();
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(n);
      }
    }
    frontier = next;
  }
  return false;
}

function label(lessonId: string, i: number, step: Step) {
  return `${lessonId} step ${i + 1} (${step.kind}): ${"text" in step ? step.text.slice(0, 50) : ""}`;
}

describe("curriculum", () => {
  it("has 8 units and at least 28 levels with unique ids", () => {
    expect(UNITS).toHaveLength(8);
    expect(LESSONS.length).toBeGreaterThanOrEqual(28);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    for (const l of LESSONS) expect(l.id).toMatch(/^[a-z0-9-]{2,32}$/);
  });

  it("starts from the starting position and ends with a full game", () => {
    const first = LESSONS[0].steps[0];
    expect("fen" in first && first.fen?.startsWith("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR")).toBe(true);
    const last = LESSONS[LESSONS.length - 1];
    expect(last.steps.some((s) => s.kind === "play" && s.goal === "game")).toBe(true);
  });

  it("unlocks levels in order and gates after the free ones", () => {
    const done = new Set<string>();
    expect(isUnlocked(LESSONS[0].id, done)).toBe(true);
    expect(isUnlocked(LESSONS[1].id, done)).toBe(false);
    LESSONS.slice(0, FREE_LESSONS).forEach((l) => done.add(l.id));
    expect(nextLesson(done)?.id).toBe(LESSONS[FREE_LESSONS].id);
  });

  for (const lesson of LESSONS) {
    describe(lesson.id, () => {
      it("has steps", () => expect(lesson.steps.length).toBeGreaterThan(1));
      lesson.steps.forEach((step, i) => {
        it(label(lesson.id, i, step), () => {
          const fen = "fen" in step ? step.fen : undefined;
          if (fen) {
            expect(() => load(fen)).not.toThrow();
            expect(sideNotToMoveInCheck(fen), "side not to move is in check").toBe(false);
          }
          for (const s of [...(("highlights" in step && step.highlights) || []), ...(("arrows" in step && step.arrows?.flat()) || [])]) {
            expect(s).toMatch(SQUARE);
          }
          switch (step.kind) {
            case "info":
              expect(step.text.length).toBeGreaterThan(5);
              break;
            case "tap":
              expect(step.answer.length).toBeGreaterThan(0);
              expect(new Set(step.answer).size).toBe(step.answer.length);
              step.answer.forEach((s) => expect(s).toMatch(SQUARE));
              break;
            case "choice":
              expect(step.options.length).toBeGreaterThanOrEqual(2);
              expect(step.answer).toBeGreaterThanOrEqual(0);
              expect(step.answer).toBeLessThan(step.options.length);
              break;
            case "place":
              for (const s of step.squares) expect(load(step.fen).get(s)).toBeFalsy();
              expect(step.piece).toMatch(/^[KQRBNPkqrbnp]$/);
              break;
            case "stars":
              if (!step.capture) expect(step.stars?.length).toBeGreaterThan(0);
              expect(starsSolvable(step), "stars can be collected within the move limit").toBe(true);
              break;
            case "move":
              expect(solvable(step), "some move meets the goal").toBe(true);
              if (step.goal.type === "escape") expect(load(step.fen).inCheck()).toBe(true);
              if (step.goal.type === "nomate") {
                // there must be a wrong answer too, or the step teaches nothing
                const fails = allMoves(step.fen).some(([f, t]) => !checkMove(step.goal, step.fen, play(step.fen, f, t)!).ok);
                expect(fails).toBe(true);
              }
              break;
            case "play":
              expect(turn(step.fen)).toBe(step.side ?? "w");
              expect(allMoves(step.fen).length).toBeGreaterThan(0);
              if (step.goal === "develop" || step.goal === "mate") expect(step.moves ?? 1).toBeGreaterThan(0);
              break;
          }
        });
      });
    });
  }
});

describe("server level list", () => {
  it("matches the curriculum, in order", async () => {
    const { readFileSync, readdirSync } = await import("node:fs");
    const dir = "supabase/migrations";
    // the newest migration that defines the list wins
    const file = readdirSync(dir)
      .filter((f) => /function public\._learn_lessons\(\)/.test(readFileSync(`${dir}/${f}`, "utf8")))
      .sort()
      .pop()!;
    const sql = readFileSync(`${dir}/${file}`, "utf8");
    const list = sql.slice(sql.indexOf("select array["), sql.indexOf("]::text[]"));
    const ids = [...list.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]);
    expect(ids).toEqual(LESSONS.map((l) => l.id));
  });
});
