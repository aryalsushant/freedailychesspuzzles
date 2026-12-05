# Design decisions

Short records of the choices that shape the codebase: the problem, what was chosen, and what it costs. Newest last.

---

## 1. Game logic lives in Postgres functions, not API routes

**Problem.** A timed leaderboard is only worth anything if moves, times and penalties can't be forged from the browser.

**Decision.** Every write goes through a `security definer` Postgres function called with `supabase.rpc` (`open_puzzle`, `play_move`, `use_hint`, `reveal_solution`, `complete_lesson`…). Tables have row-level security and, for the game tables, no client write policies at all. Internal helpers (`_maybe_finish_run`, `_credit_streak`) have `execute` revoked from client roles.

**Why not Next.js route handlers?** They would need a service key on the server and would re-implement checks the database can enforce in the same transaction as the write. Keeping the rules next to the data means one round trip per move and no second source of truth.

**Cost.** Logic is in SQL, which is harder to unit test; it is covered by end-to-end tests against a mocked API and by keeping each function small. Schema changes are plain ordered files in `supabase/migrations/`.

## 2. Today's positions are sent one at a time, on demand

**Problem.** If today's six positions are in the page or the API response, anyone can solve them offline before starting the clock.

**Decision.** `get_daily` returns today's set without positions. `open_puzzle(idx)` starts that puzzle's server clock and only then returns its position, and refuses puzzle *n* until *n-1* is finished. Solutions are returned when a puzzle ends; past days are fully public.

**Cost.** The start screen can't preview today's first position, and the share image for today uses a stock opening.

## 3. No cron: the schedule is written years ahead

**Problem.** A daily game must change at midnight UTC without anyone, or any job, doing anything.

**Decision.** `scripts/seed.mjs` writes one `daily_sets` row per day, years ahead. "Today" is `today_utc()`, and RLS only exposes rows with `day <= today_utc()`. At midnight the next row becomes visible. The client also notices the date change mid-session and offers the new set.

**Cost.** Changing a future day means editing rows, not config. Re-running the seeder only fills missing days.

## 4. Guests are real (anonymous) users, upgraded in place

**Problem.** Asking for an account before the first puzzle loses most visitors; letting guests play without one usually means their progress is lost or has to be merged later.

**Decision.** Pressing Play calls `signInAnonymously`, so a guest has a user id, runs, a streak and lesson progress from the first move. Creating an account calls `updateUser({ email })` on that same session, and after the email link is confirmed the same id is a full account. Nothing has to be migrated.

**Cost.** Anonymous users accumulate in `auth.users`; crawlers never create them because nothing signs in until Play is pressed. Noob Mode asks for an account after two levels, which `complete_lesson` enforces on the server.

## 5. One streak function for puzzles and lessons

**Problem.** Noob Mode levels had to count for the same daily streak as the puzzles, with freezes, without the two rules drifting apart.

**Decision.** The streak rules were extracted into `_credit_streak(user, day)` and both `_maybe_finish_run` (daily set) and `complete_lesson` (first completion of a level) call it. The displayed streak is computed by `live_streak()`, so a lapsed streak reads 0 without a nightly job.

## 6. Lessons are data, checked by the test suite

**Problem.** 28 levels and about 200 steps written by hand will contain impossible positions, unsolvable star paths and games that can't be won.

**Decision.** Levels are typed objects (`src/lib/learn/curriculum/`) interpreted by a small engine. CI loads every position, rejects impossible checks, checks that every move goal has an answer and every scripted line is legal, solves every star step by breadth-first search within its move limit, and simulates every "play it out" step against its opponent until the learner's side wins. The same search runs in the app, so a star step that can no longer be finished restarts and can show the way.

**Cost.** Writing a level means satisfying the tests, which is the point.

## 7. A small engine instead of Stockfish

**Problem.** Beginners need an opponent that loses in instructive ways, and lessons need opponents with a job (a lone king that runs, a side that only pushes pawns).

**Decision.** `src/lib/learn/bot.ts`: a two-ply alpha-beta search with material, centralisation and pawn-advance terms, plus noise per style. Under 200 lines, no WebAssembly, no worker, nothing to download.

**Cost.** It is weak, on purpose. The hint in the practice game uses the strongest style, which is still only two plies.

## 8. Tests never touch production

**Decision.** Playwright intercepts every Supabase request (`e2e/mock-supabase.ts`) and fails the test if any request would have reached the real project. CI runs lint, typecheck, unit tests, a production build and the e2e suite on desktop and mobile in the official Playwright image.

**Cost.** The mock has to follow API changes; a mismatch shows up as a failing test, not a silent pass.
