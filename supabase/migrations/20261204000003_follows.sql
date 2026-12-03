-- Friends leaderboard: accounts follow other accounts by username.
-- Like the rest of the schema, the table has no policies; RPCs do the work.
create table public.follows (
  follower uuid not null references public.profiles on delete cascade,
  followee uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);
create index follows_followee_idx on public.follows (followee);
alter table public.follows enable row level security;

-- Raises unless the caller is signed in with a real (non-guest) account.
create function public._account_uid() returns uuid
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null or coalesce((select is_anonymous from auth.users where id = uid), true) then
    raise exception 'Create an account to follow players' using errcode = '42501';
  end if;
  return uid;
end $$;
revoke execute on function public._account_uid() from public, anon, authenticated;

create function public.follow(p_username text) returns void
language plpgsql volatile security definer set search_path = public as $$
declare me uuid := _account_uid(); them uuid;
begin
  select id into them from profiles where username = p_username::citext;
  if them is null then raise exception 'No player called %', p_username using errcode = 'P0002'; end if;
  if them = me then raise exception 'You cannot follow yourself' using errcode = '22023'; end if;
  if (select count(*) from follows where follower = me) >= 500 then
    raise exception 'You can follow up to 500 players' using errcode = '54000';
  end if;
  insert into follows (follower, followee) values (me, them) on conflict do nothing;
end $$;

create function public.unfollow(p_username text) returns void
language sql volatile security definer set search_path = public as $$
  delete from follows f using profiles p
   where f.follower = _account_uid() and f.followee = p.id and p.username = p_username::citext
$$;

create function public.my_following() returns table (username text, country text)
language sql stable security definer set search_path = public as $$
  select p.username::text, p.country from follows f join profiles p on p.id = f.followee
   where f.follower = auth.uid() order by p.username
$$;

revoke execute on function public.follow(text), public.unfollow(text), public.my_following() from public, anon;
grant execute on function public.follow(text), public.unfollow(text), public.my_following() to authenticated;

-- Leaderboard: optional "following" scope (you plus the players you follow)
-- and a per-row "following" flag for the follow buttons.
drop function if exists public.get_leaderboard(date, int, text);
create function public.get_leaderboard(p_day date default null, p_limit int default 100,
                                       p_country text default null, p_scope text default null)
returns table (rank bigint, username text, country text, total_ms int, solved smallint,
               mistakes smallint, hints smallint, streak int, is_me boolean, following boolean)
language sql stable security definer set search_path = public as $$
  with ranked as (
    select rank() over (order by r.solved desc, r.total_ms asc) as rank,
           pr.username::text, pr.country, r.total_ms, r.solved, r.mistakes, r.hints,
           live_streak(pr) as streak, r.user_id = auth.uid() as is_me,
           exists (select 1 from follows f where f.follower = auth.uid() and f.followee = r.user_id) as following
      from runs r join profiles pr on pr.id = r.user_id join auth.users u on u.id = r.user_id
     where r.day = coalesce(p_day, today_utc()) and r.finished_at is not null
       and pr.username is not null and not u.is_anonymous
       and (nullif(p_country, '') is null or pr.country = upper(p_country))
       and (p_scope is distinct from 'following'
            or r.user_id = auth.uid()
            or exists (select 1 from follows f where f.follower = auth.uid() and f.followee = r.user_id))
  )
  select * from ranked where rank <= least(greatest(p_limit, 1), 500) or is_me order by rank, username
$$;
revoke execute on function public.get_leaderboard(date, int, text, text) from public;
grant execute on function public.get_leaderboard(date, int, text, text) to anon, authenticated;
