#!/usr/bin/env node
// Builds a curated puzzle pool from the Lichess open puzzle database (CC0).
//
//   curl -LO https://database.lichess.org/lichess_db_puzzle.csv.zst
//   zstd -dc lichess_db_puzzle.csv.zst | node scripts/build-pool.mjs > data/pool.json
//
// Each daily set has six slots of rising difficulty. For every slot we keep
// well-tested puzzles (low rating deviation, high popularity, many plays) whose
// length suits the level, then pick a deterministic pseudo-random sample.
import { createInterface } from "node:readline";
import { createHash } from "node:crypto";

export const BANDS = [
  { slot: 1, label: "Beginner", min: 400, max: 950, plies: [2, 4], minPlays: 500 },
  { slot: 2, label: "Easy", min: 1000, max: 1300, plies: [2, 4], minPlays: 3000 },
  { slot: 3, label: "Intermediate", min: 1350, max: 1650, plies: [2, 6], minPlays: 2000 },
  { slot: 4, label: "Advanced", min: 1700, max: 2000, plies: [4, 6], minPlays: 1500 },
  { slot: 5, label: "Expert", min: 2050, max: 2350, plies: [4, 8], minPlays: 800 },
  { slot: 6, label: "Master", min: 2400, max: 2900, plies: [4, 10], minPlays: 400 },
];

const PER_BAND = Number(process.env.PER_BAND ?? 1600);
const hash = (s) => createHash("sha1").update("fdcp:" + s).digest("hex");

const buckets = BANDS.map(() => []);
let header = null;
let seen = 0;

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of rl) {
  if (!header) {
    header = Object.fromEntries(line.split(",").map((h, i) => [h, i]));
    continue;
  }
  seen++;
  const c = line.split(",");
  const rating = +c[header.Rating];
  const rd = +c[header.RatingDeviation];
  const pop = +c[header.Popularity];
  const plays = +c[header.NbPlays];
  if (rd > 80 || pop < 90) continue;
  const moves = c[header.Moves].split(" ");
  const themes = c[header.Themes].split(" ").filter(Boolean);
  if (themes.includes("veryLong")) continue;
  for (let b = 0; b < BANDS.length; b++) {
    const band = BANDS[b];
    if (rating < band.min || rating > band.max) continue;
    if (plays < band.minPlays) continue;
    if (moves.length < band.plies[0] || moves.length > band.plies[1]) continue;
    buckets[b].push({
      id: c[header.PuzzleId],
      fen: c[header.FEN],
      moves,
      rating,
      rd,
      popularity: pop,
      plays,
      themes,
      gameUrl: c[header.GameUrl],
      openingTags: (c[header.OpeningTags] ?? "").split(" ").filter(Boolean),
      slot: band.slot,
      h: hash(c[header.PuzzleId]),
    });
  }
}

const pool = buckets.map((list, i) => {
  list.sort((a, b) => (a.h < b.h ? -1 : 1));
  process.stderr.write(`slot ${BANDS[i].slot} ${BANDS[i].label}: ${list.length} candidates\n`);
  return list.slice(0, PER_BAND).map(({ h, ...p }) => p);
});
process.stderr.write(`scanned ${seen} puzzles\n`);
process.stdout.write(JSON.stringify(pool.flat()));
