-- Every finished run now appears on the daily board. Guests, and accounts that
-- haven't picked a username, show without a name (the page labels them
-- "Anonymous"). This matches my_standing, which already ranked everyone, so the
-- rank a guest sees after finishing is a row they can find on the board.
-- Signing up keeps the same user id, so the row picks up the new username.
-- Weekly, all-time and streak boards stay accounts-only.

create or replace function public.get_leaderboard(p_day date default null, p_limit int default 100,
                                                  p_country text default null, p_scope text default null)
returns table (rank bigint, username text, country text, total_ms int, solved smallint,
               mistakes smallint, hints smallint, streak int, is_me boolean, following boolean)
language sql stable security definer set search_path = public as $$
  with ranked as (
    select rank() over (order by r.solved desc, r.total_ms asc) as rank,
           case when u.is_anonymous then null else pr.username::text end as username,
           case when u.is_anonymous then null else pr.country end as country,
           r.total_ms, r.solved, r.mistakes, r.hints,
           live_streak(pr) as streak, r.user_id = auth.uid() as is_me,
           exists (select 1 from follows f where f.follower = auth.uid() and f.followee = r.user_id) as following
      from runs r join profiles pr on pr.id = r.user_id join auth.users u on u.id = r.user_id
     where r.day = coalesce(p_day, today_utc()) and r.finished_at is not null
       and (nullif(p_country, '') is null or (not u.is_anonymous and pr.country = upper(p_country)))
       and (p_scope is distinct from 'following'
            or r.user_id = auth.uid()
            or exists (select 1 from follows f where f.follower = auth.uid() and f.followee = r.user_id))
  )
  select * from ranked where rank <= least(greatest(p_limit, 1), 500) or is_me order by rank, username nulls last
$$;
revoke execute on function public.get_leaderboard(date, int, text, text) from public;
grant execute on function public.get_leaderboard(date, int, text, text) to anon, authenticated;
