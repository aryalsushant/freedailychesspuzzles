# Roadmap and status

Working list for the build. Tick items as PRs merge.

## Done
- [x] Puzzle pool from Lichess open DB, schema, server-side move validation (#1, PR #14)
- [x] Foundation: tokens, layout, header/footer, data layer (PR #15)

## In progress
- [ ] Board component (#2), sounds (#3), puzzle player (#4), daily experience (#5)
- [ ] Accounts, streaks, leaderboards (#6 #7 #8), parallel branch
- [ ] Archive, themes, technical SEO, content pages (#9 #10), parallel branch

## Next
- [ ] Home page: hero copy, today's player, yesterday link, HomeJsonLd
- [ ] Results screen: share text, countdown, standing, mini leaderboard
- [ ] Tests: vitest units (engine rules, share text, dates), Playwright e2e solving today's set (#12)
- [ ] CI workflow (#13)
- [ ] Deploy: Vercel project from GitHub, env vars, domain freedailychesspuzzles.com via Namecheap DNS, Supabase site URL to prod
- [ ] Polish pass: mobile layout, dark theme, motion, accessibility (keyboard move input), Lighthouse
- [ ] Review pass: code review of every area, security review of RPCs

## Later ideas
- Move-by-move review of finished puzzles
- Board and piece themes
- Email reminders for streaks
- Friends leaderboard
