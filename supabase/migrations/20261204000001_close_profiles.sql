-- profiles was readable by anyone through the table API, which listed every
-- guest's user id and streak data. The app only reads profiles through
-- definer RPCs (my_profile, get_leaderboard, get_streak_leaderboard), so the
-- table no longer needs a public policy.
drop policy if exists "profiles are public" on public.profiles;
