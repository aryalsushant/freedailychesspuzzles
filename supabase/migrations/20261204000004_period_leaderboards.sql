-- "This week" and "All time" boards. Accounts only, finished runs only.
--   week: Saturday 00:00 UTC to Friday 23:59 UTC. Ranked like a day: most
--         puzzles solved, then least total time.
--   all:  every day played. Ranked by average puzzles solved per day, then
--         average time per day, then more days played.
create function public.week_start(p_day date) returns date
language sql immutable set search_path = public as $$
  -- dow: Sunday 0 ... Saturday 6, so a Saturday maps back 0 days and a Friday 6.
  select p_day - ((extract(dow from p_day)::int + 1) % 7)
$$;

create function public.get_period_leaderboard(p_period text default 'week', p_limit int default 100,
                                              p_country text default null, p_scope text default null)
returns table (rank bigint, username text, country text, days int, solved int, total_ms bigint,
               avg_ms int, avg_solved numeric, streak int, is_me boolean, following boolean)
language sql stable security definer set search_path = public as $$
  with agg as (
    select r.user_id, count(*)::int as days, sum(r.solved)::int as solved, sum(r.total_ms)::bigint as total_ms,
           round(avg(r.total_ms))::int as avg_ms, round(avg(r.solved), 2) as avg_solved
      from runs r join auth.users u on u.id = r.user_id
     where r.finished_at is not null and not u.is_anonymous
       and (p_period = 'all' or r.day between week_start(today_utc()) and week_start(today_utc()) + 6)
     group by r.user_id
  ), ranked as (
    select case when p_period = 'all'
                then rank() over (order by a.avg_solved desc, a.avg_ms asc, a.days desc)
                else rank() over (order by a.solved desc, a.total_ms asc) end as rank,
           pr.username::text, pr.country, a.days, a.solved, a.total_ms, a.avg_ms, a.avg_solved,
           live_streak(pr) as streak, a.user_id = auth.uid() as is_me,
           exists (select 1 from follows f where f.follower = auth.uid() and f.followee = a.user_id) as following
      from agg a join profiles pr on pr.id = a.user_id
     where pr.username is not null
       and (nullif(p_country, '') is null or pr.country = upper(p_country))
       and (p_scope is distinct from 'following' or a.user_id = auth.uid()
            or exists (select 1 from follows f where f.follower = auth.uid() and f.followee = a.user_id))
  )
  select * from ranked where rank <= least(greatest(p_limit, 1), 500) or is_me order by rank, username
$$;
revoke execute on function public.get_period_leaderboard(text, int, text, text) from public;
grant execute on function public.get_period_leaderboard(text, int, text, text) to anon, authenticated;
