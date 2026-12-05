# Free Daily Chess Puzzles

[![CI](https://github.com/aryalsushant/freedailychesspuzzles/actions/workflows/ci.yml/badge.svg)](https://github.com/aryalsushant/freedailychesspuzzles/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ecf8e?logo=supabase&logoColor=white)
![Lighthouse](https://img.shields.io/badge/Lighthouse-100%2F100%2F100%2F100-0cce6b?logo=lighthouse&logoColor=white)

**Live:** [freedailychesspuzzles.com](https://freedailychesspuzzles.com)

A daily chess puzzle game in the style of Wordle. Every day at 00:00 UTC everyone gets the same six puzzles, easiest first. The clock runs from the first move, wrong moves and hints cost seconds, and the fastest times go on the leaderboard. There are streaks with freezes, friends and country boards, an archive of every past set, and **Noob Mode**: a 28-level course that takes someone who has never played chess to a full game.

It is a production app with real users: server-validated moves, guest accounts that upgrade in place, transactional email on its own domain, analytics, and CI with unit and browser tests on every pull request.

| Today's set | Results | Leaderboard |
| --- | --- | --- |
| ![A daily puzzle in play](docs/screenshots/desktop-puzzle.jpg) | ![Results after six puzzles](docs/screenshots/desktop-results.jpg) | ![Daily leaderboard](docs/screenshots/desktop-leaderboard.jpg) |
| **Noob Mode path** | **A lesson** | **Cheat sheet** |
| ![Noob Mode level path on a phone](docs/screenshots/mobile-learn.jpg) | ![The first lesson step](docs/screenshots/desktop-lesson.jpg) | ![Chess cheat sheet](docs/screenshots/desktop-cheat-sheet.jpg) |

<sub>Screenshots are taken by `e2e/zz-readme-shots.spec.ts` against a mocked backend, so names and numbers are test data.</sub>

---

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Where the puzzles come from](#where-the-puzzles-come-from)
- [How a new set appears every day](#how-a-new-set-appears-every-day)
- [Keeping the game fair](#keeping-the-game-fair)
- [Data model and API](#data-model-and-api)
- [Accounts and sessions](#accounts-and-sessions)
- [Streaks and leaderboards](#streaks-and-leaderboards)
- [Noob Mode: the lesson engine](#noob-mode-the-lesson-engine)
- [Frontend](#frontend)
- [Performance and SEO](#performance-and-seo)
- [Testing and CI](#testing-and-ci)
- [Running it locally](#running-it-locally)
- [Project layout](#project-layout)
- [Credits and licences](#credits-and-licences)

---

## Features

| Area | What it does |
| --- | --- |
| Daily set | 6 puzzles a day, rated from about 400 (mate in 1) to 2900 (master). Same set for everyone, new at 00:00 UTC. |
| Timed play | The clock starts on **Play**. Wrong move +10 s, hint +15 s, show solution +60 s. Puzzles unlock in order. |
| Board | Custom React board: click or drag, legal-move dots, arrows and circles with right-click, promotion picker, animated captures, keyboard and typed-move input (`Nf3`, `e8=Q`, `g1f3`) for screen readers. Synthesised sound effects (Web Audio, no audio files). |
| Leaderboards | Today, This week (Sat to Fri), All time (average per day) and Streaks. Filter by country or by people you follow. Guests appear on the daily board as Anonymous. |
| Streaks | One day per UTC day. A freeze is earned every 5 days (hold 2) and fills a missed day. Finishing the daily set **or** a new Noob Mode level keeps the streak. |
| Archive | Every past set, by month, with solutions, ratings, themes and a link to the original game. 20+ theme hubs (forks, pins, mate in 2…) with guides. |
| Sharing | A Wordle-style result packed into the URL (`/s/186-ccafco-305-s12`), with its own Open Graph image rendered at the edge. |
| Noob Mode | 8 units, 28 levels: the board, every piece, setup, captures, check, mate, draws, castling, promotion, en passant, forks, pins, basic mates, opening rules, traps, notation and a full game against a built-in engine. Plus a practice game against the engine at three levels and a one-page cheat sheet. |
| Accounts | Play as a guest straight away; add an email later and keep everything. Password or magic link. |
| Owner dashboard | `/admin`: players, finishes and sign-ups by day and week, and where players stop within the set. |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Next.js client components<br/>board, player, lessons]
    SB[supabase-js<br/>session in localStorage]
  end
  subgraph Vercel
    RSC[Server components<br/>Partial Prerendering + use cache]
    OG[Edge OG images]
  end
  subgraph Supabase
    AUTH[Auth<br/>anonymous + email]
    RPC[Postgres RPCs<br/>security definer]
    DB[(Postgres<br/>RLS on every table)]
  end
  LICHESS[(Lichess open<br/>puzzle database)] -->|build-pool.mjs + seed.mjs| DB
  UI --> SB --> AUTH
  SB -->|rpc: open_puzzle, play_move, complete_lesson…| RPC --> DB
  RSC -->|cached reads: past sets, boards| RPC
  UI <-->|HTML + RSC payload| RSC
  OG --> RPC
  AUTH -->|email via Resend| MAIL[hello@ domain]
```

- **No custom backend server.** All game logic that has to be trusted lives in Postgres functions (`security definer`, `search_path` pinned). The client only calls RPCs; tables are closed by row-level security.
- **Server-rendered where it can be, client where it must be.** Archive, theme pages, leaderboards and lesson pages are prerendered and cached. Today's game, accounts and lessons hydrate on the client.

The reasoning behind the main choices (Postgres functions as the API, positions on demand, no cron, guests upgraded in place, one streak function, lessons as tested data, a tiny engine, mocked e2e) is in [docs/DECISIONS.md](docs/DECISIONS.md).

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | **Next.js 16** (App Router, React 19, Cache Components, Partial Prerendering, Turbopack) | Static shells with streamed dynamic parts; `"use cache"` with explicit lifetimes per data source. |
| Language | **TypeScript** (strict) | One type set (`src/lib/types.ts`) shared by the RPC client and the UI. |
| Styling | **Tailwind CSS 4** with a small component layer (`.btn`, `.panel`, `.plaque`, `.meter`) | A game-UI look (framed panels, chunky buttons) in plain CSS, light and dark themes, 5 board colour schemes. |
| Database and auth | **Supabase** (Postgres, Auth, RLS) | Postgres functions as the API; anonymous sign-in for guests. |
| Chess rules | **chess.js** | Move generation and validation on the client; the server checks against stored solutions. |
| Email | **Resend** via Supabase SMTP, own domain | Confirmation, magic-link and reset emails from `hello@freedailychesspuzzles.com`, links verified at `/auth/confirm`. |
| Hosting | **Vercel** | Git-connected: every PR gets a preview, `main` deploys to production. Web Analytics. |
| Tests | **Vitest** (300+ unit tests), **Playwright** (desktop + mobile e2e), GitHub Actions | Every PR runs lint, typecheck, unit tests, a production build and the e2e suite. |

## Where the puzzles come from

All puzzles come from the [Lichess open puzzle database](https://database.lichess.org/#puzzles), released under **CC0**. Each record has a starting position (FEN), the solution line, a Glicko-2 rating with its deviation, popularity (player votes), play count, themes, and the source game.

`scripts/build-pool.mjs` streams the compressed CSV (`zstd -dc … | node scripts/build-pool.mjs`) line by line, so the multi-gigabyte file never sits in memory, and keeps only well-tested puzzles:

- rating deviation ≤ 80 (the rating is reliable) and popularity ≥ 90 (players liked it);
- no `veryLong` lines;
- six difficulty bands, each with its own rating window, line length and minimum play count:

| Slot | Label | Rating | Plies | Min plays |
| --- | --- | --- | --- | --- |
| 1 | Beginner | 400–950 | 2–4 | 500 |
| 2 | Easy | 1000–1300 | 2–4 | 3000 |
| 3 | Intermediate | 1350–1650 | 2–6 | 2000 |
| 4 | Advanced | 1700–2000 | 4–6 | 1500 |
| 5 | Expert | 2050–2350 | 4–8 | 800 |
| 6 | Master | 2400–2900 | 4–10 | 400 |

Candidates in each band are ordered by a salted SHA-1 of the puzzle id, a deterministic shuffle, so rebuilding the pool gives the same result. The first 1,600 per band are kept: **9,600 puzzles, enough for 1,600 days (about 4.4 years) of unique sets.**

For puzzles that end in mate, `scripts/alt-mates.mjs` replays the line and records every move that also mates on the last ply. The server accepts any of them, so a player isn't marked wrong for finding a different mate.

## How a new set appears every day

There is no cron job. `scripts/seed.mjs` upserts the pool into `puzzles` and writes the schedule into `daily_sets` years ahead: one row per day, `number` (set #1 was 2026-06-01) and six puzzle ids. While filling each day it looks a few puzzles ahead in each band so the same motif (fork, pin, mate in 2…) doesn't appear twice in one set. Re-running it only adds missing days and never reuses a puzzle.

"Today" is a Postgres function, `today_utc()`. At midnight UTC the next row simply becomes visible:

- RLS on `daily_sets` only exposes rows with `day <= today_utc()`, so future sets can't be read early.
- `get_daily(day)` returns a set; solutions and game links are included **only for past days**.
- The client has a rollover guard: a player mid-set at midnight finishes the set they started, then gets a banner for the new one.

## Keeping the game fair

Today's answers never reach the browser before they're earned:

1. **Positions are hidden until the clock starts.** `get_daily` returns today's puzzles without FEN, setup move, themes or the Lichess id. `open_puzzle(idx)` starts that puzzle's server-side clock and only then returns its position.
2. **Puzzles open in order.** `open_puzzle` refuses puzzle *n* until *n-1* is finished, so you can't preview later positions.
3. **Every move is checked on the server.** `play_move(idx, uci)` compares the move with the stored line (castling notations normalised, alternative mates accepted from `alt_mates`), then returns the opponent's reply. A wrong move adds a mistake. The solution is sent only once the puzzle is finished.
4. **Time is server time.** Each puzzle's time is `finished_at - opened_at` measured in Postgres, plus penalties from `penalty_ms()`. The client clock is display only.
5. **Hints are counted where they're given.** `use_hint` records the hint before it returns the square.

## Data model and API

Tables (all with RLS; most allow no direct access at all):

| Table | Purpose |
| --- | --- |
| `puzzles` | The pool: FEN, solution line, rating, themes, opening tags, game URL, `alt_mates`, slot. No client access. |
| `daily_sets` | Schedule: `day → number, puzzle_ids[6]`. Readable up to today. |
| `profiles` | Username, country, current and best streak, freezes, last played day, totals. Read only through RPCs. |
| `runs` / `run_puzzles` | One row per player per day, and one per puzzle: opened, finished, ply, mistakes, hints, revealed, elapsed. |
| `follows` | Who follows whom, for friends boards. |
| `learn_progress` | Noob Mode: finished levels with best stars and first/last completion. |
| `admins`, `admin_emails` | Who may open `/admin`. |

The client API is a set of Postgres functions called through `supabase.rpc` (`src/lib/api.ts`): `get_daily`, `my_run`, `open_puzzle`, `play_move`, `use_hint`, `reveal_solution`, `my_profile`, `set_profile`, `get_leaderboard`, `get_period_leaderboard`, `get_streak_leaderboard`, `get_day_stats`, `my_standing`, `my_history`, `follow`, `unfollow`, `my_following`, `my_learn_progress`, `complete_lesson`, `import_learn_progress`, `admin_overview`. Internal helpers (`_maybe_finish_run`, `_credit_streak`, `_today_puzzle`…) have `execute` revoked from every client role.

Schema changes live in `supabase/migrations/` as plain, ordered SQL files.

## Accounts and sessions

- **Guests first.** Pressing Play signs the visitor in anonymously (`signInAnonymously`), so a guest has a real user id, a streak and a place on the daily board without a form. Crawlers and people who never press Play never create a user.
- **Upgrade in place.** "Create account" calls `updateUser({ email })` on the guest session. After the email link is confirmed the same user id becomes a full account, so the streak, runs and lesson progress carry over without any migration step. A password can be added afterwards (Supabase only allows it once the email is confirmed).
- **Email links on our own domain.** Templates point at `/auth/confirm?token_hash=…`, which calls `verifyOtp`, instead of Supabase's hosted redirect.
- **Stale sessions recover.** If a stored token belongs to a deleted user, the first foreign-key error triggers a fresh guest session and one retry.

## Streaks and leaderboards

- A streak day is credited by `_credit_streak(user, day)`: +1 if yesterday was played, a freeze per missed day if there are enough, otherwise back to 1. Every 5th day earns a freeze (max 2). `live_streak()` shows 0 once a streak has lapsed, without a nightly job.
- Both the daily set (`_maybe_finish_run`) and Noob Mode (`complete_lesson`, first completion of a level) call the same function, so the rules can't drift apart.
- Boards are SQL window functions (`rank() over (order by solved desc, total_ms)`), always returning the caller's own row even outside the top N. Weekly boards run Saturday to Friday UTC; all-time boards rank by average per day played.

## Noob Mode: the lesson engine

Noob Mode (`/learn`) is a course for people who have never played. The teaching rule is **learn by playing from the starting position**: level 1 opens on a real game ready to start, and the piece order follows what can actually move from there (pawns and knights first, then the pieces they free).

- **Content as data.** `src/lib/learn/curriculum/` holds 8 units and 28 levels as typed objects. A level is a list of steps of 7 kinds: `info`, `tap` (tap every square that…), `choice`, `place` (set up the board), `stars` (collect stars or capture everything with one piece), `move` (a goal: exact line with scripted replies, any mate, any check, castle, escape check by moving/blocking/capturing, stop a mate threat), and `play` (play a position out against the computer: pawn race, the queen and rook mates, a full game).
- **Rules for teaching boards.** `rules.ts` uses chess.js with validation skipped, so a lesson can show a single rook on an empty board or let White move three times in a row to collect stars.
- **A small engine.** `bot.ts` is a two-ply alpha-beta search with material, centralisation and pawn-advance terms and tunable noise. Styles: random (still takes free pieces), easy (beatable by beginners), fair, pawns, and defend (a lone king that runs for the centre and never walks into mate in one).
- **Every level is verified.** `tests/learn-curriculum.test.ts` walks all ~200 steps: positions load, no impossible checks, every move goal has a right answer, scripted lines are legal, every star path is solvable within its move limit (breadth-first search), every "stop the threat" step also has a wrong answer, and the server's whitelist of level ids matches the curriculum.
- **Progress** is kept on the device and in `learn_progress`. Guests can play two levels; then they're asked for an account, and guest progress becomes the account's. A new level counts for the daily streak; replays only improve stars.
- **Every game is winnable.** `tests/learn-games.test.ts` plays each of the 10 "play it out" steps with a two-ply engine on the learner's side against that level's opponent and checks it wins within the move limit.
- **No dead ends.** Star steps run the same breadth-first search after every move: if the stars can no longer be collected within the limit (say a pawn has walked into a square with no moves left), the step says so and starts over, and after two tries an arrow shows the next move of a shortest way. Move steps show the answer after two misses, tap steps after three.
- **Keyboard and screen readers.** Every board step can be answered by typing a square (`e4`) or a move (`Nf3`, `e2e4`, `O-O`), using the same parser as the daily puzzles.
- **After the course**: `/learn/play` is a practice game against the same engine (three levels, either colour, take back, hints, kept on the device across reloads), and `/learn/cheat-sheet` is a static reference page whose diagrams are server-rendered SVG with the move dots computed from the rules.
- **Owner funnel**: `admin_learn()` shows players per level, the guests waiting at the account step and how many went past it.

## Frontend

- **Board** (`src/components/board/board.tsx`): pointer events for click and drag in one code path, stable piece identities so moves animate instead of re-rendering, an SVG layer for arrows, circles and stars, promotion picker, shake and badge feedback, coordinates on the frame.
- **Sound** (`src/lib/sound.ts`): every effect is synthesised with the Web Audio API. The audio graph is built on the first user gesture, which moved the home page's mobile Lighthouse score from the 80s to 100.
- **Design system**: framed panels with title plaques, glossy buttons that sink when pressed, round icon buttons, framed progress bars. Light and dark themes are set before first paint by an inline script, so there's no flash.
- **Accessibility**: typed-move input, keyboard shortcuts, labelled controls, `aria-live` status lines, focus outlines, `prefers-reduced-motion` respected. Lighthouse accessibility 100 on the main pages.

## Performance and SEO

- Partial Prerendering: static shells for every page, with the leaderboard and today's state streamed in.
- `"use cache"` with explicit lifetimes: past sets are effectively immutable (cached for days), today's boards for minutes.
- Lighthouse (mobile, production, December 2026): **100 / 100 / 100 / 100** (performance, accessibility, best practices, SEO) on the home page, `/learn` and the lesson pages, LCP 1.4–1.6 s; archive, leaderboard, how-to-play and theme pages 99–100; CLS 0 site-wide.
- Structured data (`WebSite`, `Organization`, `ItemList`, `BreadcrumbList`, `FAQPage`, `Course`), canonical URLs, a generated sitemap with every archive month, theme hub and level, per-page Open Graph images rendered with `next/og` (daily sets, shared results and every Noob Mode level).

## Testing and CI

```
npm run lint        # ESLint (next config)
npm run typecheck   # tsc --noEmit
npm test            # Vitest: engine, scoring, share codes, dates, week maths, curriculum, lesson games
npm run test:e2e    # Playwright, desktop Chrome + Pixel 7
```

- The e2e suite **mocks Supabase** at the network layer (`e2e/mock-supabase.ts`) and fails any test that lets a request reach the real project, so CI never writes to production.
- GitHub Actions runs `check` (lint, typecheck, unit, build) and then `e2e` inside the official Playwright container image (no browser install per run).
- Work happens on branches with small conventional commits; every change lands through a pull request with a Vercel preview.

## Running it locally

Requirements: Node 24, a Supabase project.

```bash
npm install
cp .env.example .env.local    # then fill in the keys
```

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
SUPABASE_SECRET_KEY=<secret key, only for the seed script>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

1. Apply `supabase/migrations/*.sql` in order (SQL editor or `supabase db push`).
2. Build the pool and the schedule:
   ```bash
   curl -LO https://database.lichess.org/lichess_db_puzzle.csv.zst
   zstd -dc lichess_db_puzzle.csv.zst | node scripts/build-pool.mjs > data/pool.json
   node --env-file=.env.local scripts/seed.mjs
   ```
3. Enable anonymous sign-ins in Supabase Auth, then `npm run dev`.

## Project layout

```
src/
  app/                 routes: today, archive (/puzzles), leaderboard, stats, account,
                       learn (Noob Mode, practice game, cheat sheet), themes, share pages, admin, OG images, sitemap
  components/
    board/             the chess board
    player/            daily and archive players, results, clock, sign-up popup
    learn/             path, lesson player, step views, account step
    social/            leaderboard table, streak flame
  lib/
    api.ts             typed RPC client
    auth.tsx           session and profile context
    learn/             Noob Mode: types, rules, bot, step logic, progress, curriculum/
    share*.ts, og.tsx  share codes and Open Graph images
supabase/migrations/   ordered SQL: schema, RPCs, RLS
scripts/               pool builder, seeder, alternative mates, piece sprite
tests/                 Vitest
e2e/                   Playwright specs and the Supabase mock
docs/DECISIONS.md      design decisions and their trade-offs
docs/LESSONS.md        how to write a Noob Mode level, and what CI checks
docs/ROADMAP.md        status and review notes
```

## Credits and licences

- Puzzles: [Lichess puzzle database](https://database.lichess.org/#puzzles), CC0.
- Pieces: cburnett set by Colin M.L. Burnett, CC BY-SA 3.0 (via Lichess).
- Fonts: Lilita One, Rubik, Gabarito, Martian Mono (SIL Open Font License).
