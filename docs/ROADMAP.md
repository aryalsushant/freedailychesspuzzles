# Roadmap and status

Working list for the build. Tick items as PRs merge.

## Done
- [x] Puzzle pool from Lichess open DB, schema, server-side move validation (#1, PR #14)
- [x] Foundation: tokens, layout, header/footer, data layer (PR #15)
- [x] Board, sounds, puzzle player, daily experience (#2 #3 #4 #5)
- [x] Accounts, streaks, leaderboards (#6 #7 #8; PRs #17 #19 #20 #23)
- [x] Archive, theme hubs, technical SEO, content pages (#9 #10; PRs #18 #21 #26 #27 #28)
- [x] Redesign: "game night" identity, level colours, framed board, results screen (PR #29)
- [x] Today's set no longer leaks Lichess ids or themes (PR #30)
- [x] Unit tests (26) and CI on every PR (#12 #13, PR #31)
- [x] Deployed to Vercel, freedailychesspuzzles.com live with HTTPS, Supabase site URL set

- [x] Every page restyled to the new identity, OG images and icons too (PRs #32 #36 #38 #40 #42)
- [x] Midnight rollover guard and banner; stale sessions for deleted users recover (PR #34)
- [x] Type-your-move input for keyboard and screen-reader players (PR #35)
- [x] Security: alternative mates verified server-side (PR #37); today's schedule row hidden (PR #39)
- [x] Playwright e2e in CI, desktop and mobile (PR #41)

- [x] Profiles table closed to the public API (PR #44)
- [x] Lighthouse pass: accessibility 96 to 100 on home, contrast and accessible names (PRs #45 #48); results panel lazy-loaded (PR #46)
- [x] Account review: guest signup was broken by Supabase's anonymous-password rule; now email first, optional password after (PR #47)

- [x] Tried lazy-loading supabase-js: no gain. Same 247 KB of script and the same scripting time, because the auth provider and today's player both need the client during load. Not merged.

- [x] Step through a finished puzzle's line, with arrow keys (PR #51)
- [x] Result cards: shared links go to /s/<code> with a per-result preview image (PR #53)
- [x] Board colour schemes: periwinkle, sea, rose, slate (PR #55)
- [x] Country leaderboards; fixed country-name table removes a hydration mismatch (PR #57)
- [x] Leaderboard boards stream behind a static shell (PR #59)
- [x] One fewer serial auth request and one fewer profile request per visit (PR #60)
- [x] Home page mobile performance 82-95 to 100: the audio graph is no longer built during page load (PR #62)
- [x] Archive calendar contrast in dark mode (PR #63)
- [x] Shared date formatters; leaderboard is 100 on mobile once caches are warm (PR #65)
- [x] Leaderboard end-to-end tests: tabs, country filter, permalink and 404 (PR #67)
- [x] CI e2e runs in the Playwright image: job about 2 min, no browser or apt install; a unit test keeps the image tag in step (PR #69)
- [x] Friends leaderboard: follow players from any daily board, plus a Following filter (PR #71)
- [x] Following list on the account page: unfollow, follow by username (PR #73)
- [x] Results screen shows "Among people you follow" (PR #75)
- [x] E2E for today's results screen, fully mocked: share, Fastest today, Among people you follow (PR #77)
- [x] Start button: today's clock starts only when you press Start (PR #79)
- [x] Leaderboard tabs: Today, This week (Saturday to Friday, total time), All time (average per day), Streaks (PR #80)
- [x] Today's positions are only sent when a puzzle is opened, so none can be studied before Start (PRs #81, #82; e2e guard #83)
- [x] How to play, FAQ and leaderboard description cover the Start button and the new boards (PR #84)

- [x] Puzzles must be solved in order, enforced in the player and by `open_puzzle` (PR #88)
- [x] Vercel connected to GitHub (auto-deploys and PR previews); Search Console verified and sitemap submitted (PR #89)
- [x] Redesign in the style of established daily puzzle sites: splash screen, plain panels, statistics results, rewritten copy (PR #90)
- [x] Share images redrawn in the new style (PR #93)
- [x] Stats page shows your This week and All time rank (PR #94)
- [x] Results screen shows this week's rank next to today's (PR #96)
- [x] Game UI redesign: framed panels with title plaques, chunky buttons, round icon buttons, Lilita One + Rubik; every page's copy rewritten against the humanizer and anti-slop checklists (PR #97)
- [x] Sign-up popup for guests who finish the daily set (PR #97)

## Next
- [x] Private site numbers page at /admin (players, finishes, sign-ups by day/week/all time; owner list in `public.admins`)
- [x] Guest sessions start on Play, not page load; live-data e2e specs can no longer write to production
- [x] /admin shows where players stop within the set (per-puzzle opens, solves, hints, median time)
- [x] Share images (link previews) redrawn in the game panel style with Lilita One and Rubik
- [x] Page views: Vercel Web Analytics enabled and added; privacy, FAQ and about updated
- [x] Owner access to /admin by confirmed email (`public.admin_emails`)
- [x] Auth emails sent through Resend from hello@freedailychesspuzzles.com (domain verified, 100 emails/hour, delivery tested; #87)
- [x] hello@freedailychesspuzzles.com forwards to the owner inbox (#86)
- [x] Auth email links on our own domain: /auth/confirm verifies the token hash; the five link templates in Supabase point at it (tested with a real email)

- [x] Noob Mode (#109): 28 levels in 8 units from the starting position to a full game; lesson engine with 7 step kinds and a small built-in opponent (PR #119); progress saved per device and account, new levels count for the streak through the shared `_credit_streak` (PR #120); path page, lesson player, sign-up after level 2 (PR #121)
- [x] README rewritten as a technical write-up (PR #122) with screenshots (PR #136, #146)
- [x] Noob Mode extras: winnable-games test (PR #127), entry points (PR #125, #135), owner funnel on /admin (PR #126), practice game against the engine with resume, material count and level nudges (PR #130, #139, #145, #148), cheat sheet with print layout (PR #131, #150), keyboard play (PR #134), share images (PR #137), Course structured data (PR #140), star steps that can't dead-end (PR #142)
- [x] Noob Mode polish (Duolingo-style): number keys answer questions and Enter goes to the next level (PR #158), the path opens at the next level (PR #161), "Leave the level?" check (PR #163), Share on the level-done screen (PR #169), replay suggestion for levels short of 3 stars (PR #171), Noob Mode card on /stats (PR #165)
- [x] Practice game: resign stops the pending reply (PR #155), replay a finished game with buttons, arrow keys and the move list (PR #167)
- [x] Accessibility: the computer's moves are announced in words ("knight takes f6, check") in play steps and the practice game (PR #174)
- [x] Docs for reviewers: badges (PR #157), design decisions (PR #159), how to write a level (PR #172); faster CI (PR #156) and split e2e specs (PR #175)

## Review notes
- 2026-12-04 Lighthouse (mobile, live site): home 95/100/100/100, day page 99, leaderboard, how-to-play and theme pages 100 on every category; CLS 0 everywhere. Home LCP (2.9s simulated) is the Lilita One plaque waiting on the web font; not worth dropping the font.
- After a week of real traffic, read "Where players stop" on /admin. If most players stop at the same slot, retune that slot's rating band in the pool builder.

## Later ideas
- Piece sets (only cburnett today; needs a second set with a permissive licence)
- Email reminders for streaks
