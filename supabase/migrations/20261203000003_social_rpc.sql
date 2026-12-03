-- Profiles, leaderboards and daily stats

create or replace function public.set_profile(p_username text, p_country text default null)
returns public.profiles language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_prof profiles;
begin
  if v_uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if exists (select 1 from auth.users where id = v_uid and is_anonymous) then
    raise exception 'create an account to pick a username' using errcode = '28000';
  end if;
  if p_username !~ '^[A-Za-z0-9_]{3,20}$' then
    raise exception 'Usernames are 3-20 letters, numbers or underscores' using errcode = '22023';
  end if;
  if exists (select 1 from profiles where username = p_username::citext and id <> v_uid) then
    raise exception 'That username is taken' using errcode = '23505';
  end if;
  update profiles set username = p_username, country = nullif(upper(p_country), '')
    where id = v_uid returning * into v_prof;
  return v_prof;
end $$;

-- Streak that is still alive today (a missed day not covered by freezes resets it)
create or replace function public.live_streak(p profiles) returns int
language sql stable as $$
  select case
    when p.last_played_day is null then 0
    when today_utc() - p.last_played_day - 1 <= p.freezes then p.current_streak
    else 0 end
$$;

create or replace function public.my_profile()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id,
    'username', p.username,
    'country', p.country,
    'streak', live_streak(p),
    'bestStreak', p.best_streak,
    'freezes', p.freezes,
    'lastPlayedDay', p.last_played_day,
    'daysPlayed', p.days_played,
    'puzzlesSolved', p.puzzles_solved,
    'isAnonymous', u.is_anonymous,
    'email', u.email
  )
  from profiles p join auth.users u on u.id = p.id
  where p.id = auth.uid()
$$;

-- Daily leaderboard: most puzzles solved, then fastest total time (with penalties)
create or replace function public.get_leaderboard(p_day date default null, p_limit int default 100)
returns table (rank bigint, username text, country text, total_ms int, solved smallint,
               mistakes smallint, hints smallint, streak int, is_me boolean)
language sql stable security definer set search_path = public as $$
  with ranked as (
    select rank() over (order by r.solved desc, r.total_ms asc) as rank,
           pr.username::text, pr.country, r.total_ms, r.solved, r.mistakes, r.hints,
           live_streak(pr) as streak, r.user_id = auth.uid() as is_me
      from runs r
      join profiles pr on pr.id = r.user_id
      join auth.users u on u.id = r.user_id
     where r.day = coalesce(p_day, today_utc())
       and r.finished_at is not null
       and pr.username is not null
       and not u.is_anonymous
  )
  select * from ranked
   where rank <= least(greatest(p_limit, 1), 500) or is_me
   order by rank, username
$$;

-- All-time streak leaderboard
create or replace function public.get_streak_leaderboard(p_limit int default 100)
returns table (rank bigint, username text, country text, streak int, best_streak int,
               days_played int, is_me boolean)
language sql stable security definer set search_path = public as $$
  with s as (
    select pr.username::text, pr.country, live_streak(pr) as streak, pr.best_streak,
           pr.days_played, pr.id = auth.uid() as is_me
      from profiles pr join auth.users u on u.id = pr.id
     where pr.username is not null and not u.is_anonymous and pr.days_played > 0
  ), ranked as (
    select rank() over (order by streak desc, best_streak desc, days_played desc) as rank, s.*
      from s
  )
  select * from ranked where rank <= least(greatest(p_limit, 1), 500) or is_me
   order by rank, username
$$;

-- Aggregate stats for a day (everyone, including guests)
create or replace function public.get_day_stats(p_day date default null)
returns jsonb language sql stable security definer set search_path = public as $$
  with d as (select coalesce(p_day, today_utc()) as day),
  fin as (
    select r.* from runs r, d where r.day = d.day and r.finished_at is not null
  ),
  per as (
    select rp.idx,
           count(*) filter (where rp.finished_at is not null) as finished,
           count(*) filter (where rp.finished_at is not null and not rp.revealed) as solved,
           count(*) filter (where rp.finished_at is not null and not rp.revealed
                            and rp.mistakes = 0 and rp.hints = 0) as clean,
           percentile_cont(0.5) within group (order by rp.elapsed_ms)
             filter (where rp.finished_at is not null and not rp.revealed) as median_ms
      from run_puzzles rp, d where rp.day = d.day group by rp.idx
  )
  select jsonb_build_object(
    'day', (select day from d),
    'players', (select count(*) from runs r, d where r.day = d.day),
    'finishers', (select count(*) from fin),
    'medianTotalMs', (select percentile_cont(0.5) within group (order by total_ms) from fin),
    'bestTotalMs', (select min(total_ms) from fin where solved = 6),
    'perfect', (select count(*) from fin where solved = 6 and mistakes = 0 and hints = 0),
    'puzzles', coalesce((select jsonb_agg(jsonb_build_object(
        'idx', idx, 'finished', finished, 'solved', solved, 'clean', clean,
        'medianMs', median_ms) order by idx) from per), '[]'::jsonb)
  )
$$;

-- The caller's rank today and the share of finishers they beat
create or replace function public.my_standing(p_day date default null)
returns jsonb language sql stable security definer set search_path = public as $$
  with fin as (
    select user_id, rank() over (order by solved desc, total_ms asc) as rank
      from runs where day = coalesce(p_day, today_utc()) and finished_at is not null
  )
  select jsonb_build_object(
    'rank', (select rank from fin where user_id = auth.uid()),
    'of', (select count(*) from fin)
  )
$$;

-- Archive calendar: list of past days with their number
create or replace function public.list_days(p_from date, p_to date)
returns table (day date, number int)
language sql stable security definer set search_path = public as $$
  select day, number from daily_sets
   where day between p_from and least(p_to, today_utc())
   order by day desc
$$;

-- History for the signed-in user
create or replace function public.my_history(p_limit int default 60)
returns table (day date, number int, solved smallint, total_ms int, mistakes smallint, hints smallint)
language sql stable security definer set search_path = public as $$
  select r.day, d.number, r.solved, r.total_ms, r.mistakes, r.hints
    from runs r join daily_sets d on d.day = r.day
   where r.user_id = auth.uid() and r.finished_at is not null
   order by r.day desc limit least(p_limit, 400)
$$;

revoke execute on function public.set_profile(text, text) from public, anon;
grant execute on function public.set_profile(text, text) to authenticated;
grant execute on function public.my_profile() to authenticated;
grant execute on function public.get_leaderboard(date, int) to anon, authenticated;
grant execute on function public.get_streak_leaderboard(int) to anon, authenticated;
grant execute on function public.get_day_stats(date) to anon, authenticated;
grant execute on function public.my_standing(date) to authenticated;
grant execute on function public.list_days(date, date) to anon, authenticated;
grant execute on function public.my_history(int) to authenticated;
