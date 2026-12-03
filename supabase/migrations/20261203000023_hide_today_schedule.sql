-- daily_sets rows hold Lichess puzzle ids, and lichess.org/training/{id} shows
-- the solution. Today's row was readable through the table API, which undid
-- the get_daily fix. Only past days are readable now; the app reads today's
-- set through get_daily, which runs as definer and hides the ids.
drop policy if exists "past and present sets are public" on public.daily_sets;
create policy "past sets are public" on public.daily_sets
  for select using (day < public.today_utc());
