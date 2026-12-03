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

## Next
- [ ] Lighthouse pass on home and a day page (performance, accessibility)
- [ ] Code review pass over social components and account flows
- [ ] Profiles table: hide rows without a username from the public API
- [ ] Auto-deploy: connect Vercel GitHub app (needs owner OK); deploys go through the CLI until then
- [ ] Custom SMTP for auth emails (Supabase default mail is rate-limited), needs owner's mail provider
- [ ] Google Search Console: verify domain and submit sitemap, needs owner's Google account
- [ ] Contact mailbox hello@freedailychesspuzzles.com (used on about/privacy/terms) must exist

## Later ideas
- Move-by-move review of finished puzzles
- Board and piece themes
- Email reminders for streaks
- Friends leaderboard
