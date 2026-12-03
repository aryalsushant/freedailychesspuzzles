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

## In progress
- [ ] Restyle every remaining page to the new identity (archive, leaderboard, account, stats, content, footer, OG images)

## Next
- [ ] Playwright e2e: solve today's set in practice mode
- [ ] Polish: keyboard move input, midnight rollover while playing, Lighthouse pass
- [ ] Review pass: code review of every area, security review of RPCs
- [ ] Auto-deploy: connect Vercel GitHub app (needs owner OK); deploys go through the CLI until then
- [ ] Custom SMTP for auth emails (Supabase default mail is rate-limited)

## Later ideas
- Move-by-move review of finished puzzles
- Board and piece themes
- Email reminders for streaks
- Friends leaderboard
