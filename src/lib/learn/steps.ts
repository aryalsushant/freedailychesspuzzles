import type { Square } from "chess.js";
import { dests, load, play, squaresOf, withTurn, type Played } from "./rules";
import type { MoveGoal, PlayGoal, Side, StarsStep } from "./types";

/** Pure step logic, kept out of React so it can be tested. */

// ---------------------------------------------------------------------------
// move steps
// ---------------------------------------------------------------------------

export type MoveCheck =
  | { ok: true; done: boolean; reply?: string; next: number }
  | { ok: false };

/**
 * Checks the player's move against a goal. `at` is how far into a line we are
 * (index of the player's move). For lines, `reply` is the answer to play next.
 */
export function checkMove(goal: MoveGoal, before: string, p: Played, at = 0): MoveCheck {
  switch (goal.type) {
    case "line": {
      const want = goal.moves[at];
      const same = p.uci === want || p.uci.slice(0, 4) === want || castleAlias(p.uci, want);
      // In a mating line, any mate on the last move is right.
      if (!same && !(p.mate && at === goal.moves.length - 1)) return { ok: false };
      const reply = goal.moves[at + 1];
      const next = at + 2;
      return { ok: true, done: next >= goal.moves.length, reply, next };
    }
    case "mate":
      return p.mate ? { ok: true, done: true, next: 1 } : { ok: false };
    case "check":
      return p.check ? { ok: true, done: true, next: 1 } : { ok: false };
    case "any":
      return { ok: true, done: true, next: 1 };
    case "to": {
      if (!goal.squares.includes(p.move.to)) return { ok: false };
      if (goal.piece && goal.piece.toLowerCase() !== p.move.piece) return { ok: false };
      return { ok: true, done: true, next: 1 };
    }
    case "castle": {
      const f = p.move.flags;
      const ok = goal.side === "k" ? f.includes("k") : goal.side === "q" ? f.includes("q") : /[kq]/.test(f);
      return ok ? { ok: true, done: true, next: 1 } : { ok: false };
    }
    case "nomate":
      return hasMateInOne(p.fen) ? { ok: false } : { ok: true, done: true, next: 1 };
    case "escape": {
      // chess.js only allows legal moves, so any move gets out of check; `how` narrows it.
      if (!goal.how) return { ok: true, done: true, next: 1 };
      const how = escapeKind(before, p);
      return how === goal.how ? { ok: true, done: true, next: 1 } : { ok: false };
    }
  }
}

function castleAlias(uci: string, want: string | undefined) {
  if (!want) return false;
  const map: Record<string, string> = { e1h1: "e1g1", e1a1: "e1c1", e8h8: "e8g8", e8a8: "e8c8" };
  return map[want] === uci || map[uci] === want;
}

/** Can the side to move give checkmate right now? */
export function hasMateInOne(fen: string): boolean {
  const c = load(fen);
  for (const m of c.moves({ verbose: true })) {
    c.move(m);
    const mate = c.isCheckmate();
    c.undo();
    if (mate) return true;
  }
  return false;
}

/** How a move got out of check: by moving the king, taking the checker, or blocking. */
export function escapeKind(before: string, p: Played): "move" | "block" | "capture" {
  if (p.move.captured) {
    const c = load(before);
    const checkers = checkersOf(c.fen());
    if (checkers.includes(p.move.to)) return "capture";
  }
  if (p.move.piece === "k") return "move";
  return "block";
}

/** Squares of the pieces giving check to the side to move. */
export function checkersOf(fen: string): Square[] {
  const c = load(fen);
  const me = c.turn();
  const king = squaresOf(fen, me, "k")[0];
  if (!king) return [];
  const them: Side = me === "w" ? "b" : "w";
  const out: Square[] = [];
  for (const sq of squaresOf(fen, them)) {
    const f = withTurn(fen, them);
    const hits = load(f)
      .moves({ square: sq, verbose: true })
      .some((m) => m.to === king);
    if (hits) out.push(sq);
  }
  return out;
}

// ---------------------------------------------------------------------------
// star steps
// ---------------------------------------------------------------------------

export interface StarsState {
  fen: string;
  left: Square[];
  moves: number;
}

export function starsStart(step: StarsStep): StarsState {
  const fen = withTurn(step.fen, "w");
  return { fen, left: step.capture ? squaresOf(fen, "b") : [...(step.stars ?? [])], moves: 0 };
}

export function starsPar(step: StarsStep): number {
  if (step.par) return step.par;
  const n = step.capture ? squaresOf(step.fen, "b").length : (step.stars?.length ?? 0);
  return n + 4;
}

/** Applies a move in a stars step. White keeps the move; Black never plays. */
export function starsMove(state: StarsState, from: Square, to: Square, capture: boolean): StarsState | null {
  const p = play(state.fen, from, to);
  if (!p) return null;
  const fen = withTurn(p.fen, "w");
  const left = capture ? squaresOf(fen, "b") : state.left.filter((s) => s !== to);
  return { fen, left, moves: state.moves + 1 };
}

/**
 * The first move of a shortest way to finish a stars step from `state`, found
 * by breadth-first search over (position, stars left), or null if the rest
 * can't be done in `budget` moves. Used for the hint arrow and by the tests.
 */
export function starsHint(state: StarsState, capture: boolean, budget: number): [Square, Square] | null {
  type Node = { s: StarsState; first: [Square, Square] };
  let frontier: Node[] = [];
  const seen = new Set<string>([state.fen.split(" ")[0] + state.left.join()]);
  const expand = (s: StarsState, first: [Square, Square] | null, into: Node[]): [Square, Square] | null => {
    for (const [from, tos] of dests(s.fen)) {
      for (const to of tos) {
        const n = starsMove(s, from, to, capture);
        if (!n) continue;
        const f = first ?? [from, to];
        if (!n.left.length) return f;
        const key = n.fen.split(" ")[0] + n.left.join();
        if (seen.has(key)) continue;
        seen.add(key);
        into.push({ s: n, first: f });
      }
    }
    return null;
  };
  if (!state.left.length || budget < 1) return null;
  const done = expand(state, null, frontier);
  if (done) return done;
  for (let d = 1; d < budget; d++) {
    const next: Node[] = [];
    for (const node of frontier) {
      const hit = expand(node.s, node.first, next);
      if (hit) return hit;
    }
    frontier = next;
  }
  return null;
}

// ---------------------------------------------------------------------------
// play steps
// ---------------------------------------------------------------------------

export type Outcome = "win" | "loss" | "draw" | null;

/**
 * Has a lesson game ended? `last` is the move just played (by either side),
 * `player` the learner's colour, `count` how many moves the learner has made.
 */
export function playOutcome(goal: PlayGoal, fen: string, player: Side, last: Played | null, count: number, cap?: number): Outcome {
  const c = load(fen);
  const mover: Side = c.turn() === "w" ? "b" : "w"; // who made `last`
  const them: Side = player === "w" ? "b" : "w";

  if (goal === "promote") {
    if (last?.move.promotion) return mover === player ? "win" : "loss";
    if (!squaresOf(fen, them).length) return "win";
    if (!squaresOf(fen, player).length) return "loss";
    // stuck: whoever has to move and can't, loses
    if (c.moves().length === 0) return c.turn() === player ? "loss" : "win";
    return null;
  }

  if (goal === "capture-all") {
    if (!squaresOf(fen, them).filter((s) => load(fen).get(s)?.type !== "k").length) return "win";
    if (c.moves().length === 0) return "draw";
    if (cap && count >= cap) return "loss";
    return null;
  }

  if (goal === "develop") {
    if (cap && count >= cap && c.turn() === player) return "win";
    return null;
  }

  // mate and game
  if (c.isCheckmate()) return c.turn() === player ? "loss" : "win";
  if (c.isStalemate() || c.isInsufficientMaterial() || c.isThreefoldRepetition() || c.isDrawByFiftyMoves()) return "draw";
  if (cap && count >= cap && c.turn() === player) return "loss";
  return null;
}
