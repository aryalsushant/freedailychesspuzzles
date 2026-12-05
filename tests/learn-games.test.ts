import { describe, expect, it } from "vitest";
import { LESSONS } from "@/lib/learn/curriculum";
import { botMove } from "@/lib/learn/bot";
import { playUci } from "@/lib/learn/rules";
import { playOutcome } from "@/lib/learn/steps";
import type { PlayStep } from "@/lib/learn/types";

/** Plays a lesson game with a stronger engine on the learner's side. */
function simulate(step: PlayStep, seed: number) {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const player = step.side ?? "w";
  let fen = step.fen;
  let count = 0;
  for (let ply = 0; ply < 400; ply++) {
    const mine = fen.split(" ")[1] === player;
    const uci = botMove(fen, mine ? (step.goal === "promote" ? "pawns" : "fair") : step.bot, { rand });
    if (!uci) return playOutcome(step.goal, fen, player, null, count, step.moves) ?? (mine ? "loss" : "win");
    const p = playUci(fen, uci)!;
    fen = p.fen;
    if (mine) count++;
    const o = playOutcome(step.goal, fen, player, p, count, step.moves);
    if (o) return o;
  }
  return "draw";
}

const games = LESSONS.flatMap((l) =>
  l.steps.filter((s): s is PlayStep => s.kind === "play").map((s, i) => ({ id: `${l.id} game ${i + 1} (${s.goal}, ${s.bot})`, step: s })),
);

describe("lesson games can be won", () => {
  for (const g of games) {
    it(g.id, { timeout: 120_000 }, () => {
      // the learner's side wins at least one of three tries; stop at the first win
      const results: string[] = [];
      for (const seed of [1, 2, 3]) {
        results.push(simulate(g.step, seed));
        if (results.at(-1) === "win") break;
      }
      expect(results).toContain("win");
    });
  }
});
