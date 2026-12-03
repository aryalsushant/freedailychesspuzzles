#!/usr/bin/env node
// Seeds puzzles and the daily schedule into Supabase.
//
//   node --env-file=.env.local scripts/seed.mjs [data/pool.json]
//
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY. Safe to re-run:
// puzzles are upserted and existing days keep their puzzles.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { altMates } from "./alt-mates.mjs";

export const START_DAY = "2026-06-01"; // set #1
const DAYS = Number(process.env.DAYS ?? 1500);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

const pool = JSON.parse(readFileSync(process.argv[2] ?? "data/pool.json", "utf8"));

// The motif we try not to repeat within a single day
const MOTIFS = [
  "mateIn1", "mateIn2", "mateIn3", "mateIn4", "fork", "pin", "skewer",
  "discoveredAttack", "doubleCheck", "sacrifice", "deflection", "attraction",
  "interference", "clearance", "xRayAttack", "zugzwang", "trappedPiece",
  "hangingPiece", "promotion", "advancedPawn", "quietMove", "defensiveMove",
  "capturingDefender", "intermezzo", "exposedKing", "kingsideAttack",
  "queensideAttack", "endgame",
];
const motif = (p) => MOTIFS.find((m) => p.themes.includes(m)) ?? p.themes[0];

async function upsertPuzzles() {
  const rows = pool.map((p) => ({
    id: p.id,
    fen: p.fen,
    moves: p.moves,
    rating: p.rating,
    rating_deviation: p.rd,
    popularity: p.popularity,
    nb_plays: p.plays,
    themes: p.themes,
    game_url: p.gameUrl,
    opening_tags: p.openingTags,
    slot: p.slot,
    alt_mates: altMates(p),
  }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from("puzzles").upsert(rows.slice(i, i + 500));
    if (error) throw error;
    process.stdout.write(`\rpuzzles ${Math.min(i + 500, rows.length)}/${rows.length}`);
  }
  process.stdout.write("\n");
}

function addDays(iso, n) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

async function schedule() {
  // PostgREST returns at most 1000 rows per request, so page through.
  const existing = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("daily_sets")
      .select("day, puzzle_ids")
      .order("day")
      .range(from, from + 999);
    if (error) throw error;
    existing.push(...data);
    if (data.length < 1000) break;
  }
  const used = new Set(existing.flatMap((d) => d.puzzle_ids));
  const have = new Set(existing.map((d) => d.day));

  const queues = [1, 2, 3, 4, 5, 6].map((s) =>
    pool.filter((p) => p.slot === s && !used.has(p.id)),
  );

  const rows = [];
  for (let n = 0; n < DAYS; n++) {
    const day = addDays(START_DAY, n);
    if (have.has(day)) continue;
    const seen = new Set();
    const ids = [];
    for (const q of queues) {
      if (!q.length) throw new Error(`pool exhausted at ${day}`);
      // look a little ahead for a motif we have not used today
      let pick = q.findIndex((p, i) => i < 12 && !seen.has(motif(p)));
      if (pick < 0) pick = 0;
      const [p] = q.splice(pick, 1);
      seen.add(motif(p));
      ids.push(p.id);
    }
    rows.push({ day, number: n + 1, puzzle_ids: ids });
  }
  for (let i = 0; i < rows.length; i += 500) {
    const { error: e } = await db.from("daily_sets").insert(rows.slice(i, i + 500));
    if (e) throw e;
  }
  console.log(`daily sets: ${rows.length} new, ${have.size} kept`);
}

await upsertPuzzles();
await schedule();
