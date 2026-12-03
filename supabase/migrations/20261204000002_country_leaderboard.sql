-- Optional country filter for the daily leaderboard; ranks are within the
-- country. Dropped first because a new parameter would otherwise create an
-- overload that PostgREST can't choose between.
drop function if exists public.get_leaderboard(date, int);

create function public.get_leaderboard(p_day date default null, p_limit int default 100, p_country text default null)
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
       and (nullif(p_country, '') is null or pr.country = upper(p_country))
  )
  select * from ranked
   where rank <= least(greatest(p_limit, 1), 500) or is_me
   order by rank, username
$$;

revoke execute on function public.get_leaderboard(date, int, text) from public;
grant execute on function public.get_leaderboard(date, int, text) to anon, authenticated;
