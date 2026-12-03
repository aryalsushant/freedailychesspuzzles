-- Private numbers for the site owner: players, runs and sign-ups by day, week
-- and all time. Only users listed in public.admins can call admin_overview().

create table public.admins (
  user_id uuid primary key references auth.users on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- No policies: nobody reads or writes this table through the API.

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.admin_overview(p_days int default 60)
returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
declare
  n int := least(greatest(coalesce(p_days, 60), 7), 400);
  first_day date := (now() at time zone 'utc')::date - (n - 1);
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  with
  days as (
    select d::date as day from generate_series(first_day, (now() at time zone 'utc')::date, interval '1 day') d
  ),
  run_days as (
    select r.day,
           count(*) as started,
           count(*) filter (where r.finished_at is not null) as finished,
           count(*) filter (where r.finished_at is not null and r.solved = 6) as solved_all,
           count(*) filter (where r.finished_at is not null and r.solved = 6 and r.mistakes = 0 and r.hints = 0) as perfect,
           count(*) filter (where u.is_anonymous) as guest_runs,
           count(*) filter (where exists (select 1 from public.runs p where p.user_id = r.user_id and p.day < r.day)) as returning_players,
           percentile_cont(0.5) within group (order by r.total_ms) filter (where r.finished_at is not null) as median_ms
    from public.runs r
    join auth.users u on u.id = r.user_id
    where r.day >= first_day
    group by r.day
  ),
  guest_days as (
    select (created_at at time zone 'utc')::date as day, count(*) as n
    from auth.users where is_anonymous and created_at >= first_day group by 1
  ),
  account_days as (
    select (coalesce(email_confirmed_at, created_at) at time zone 'utc')::date as day, count(*) as n
    from auth.users
    where not is_anonymous and coalesce(email_confirmed_at, created_at) >= first_day
    group by 1
  ),
  daily as (
    select d.day,
           coalesce(r.started, 0) as started,
           coalesce(r.finished, 0) as finished,
           coalesce(r.solved_all, 0) as solved_all,
           coalesce(r.perfect, 0) as perfect,
           coalesce(r.guest_runs, 0) as guest_runs,
           coalesce(r.returning_players, 0) as returning_players,
           r.median_ms::int as median_ms,
           coalesce(g.n, 0) as new_guests,
           coalesce(a.n, 0) as new_accounts
    from days d
    left join run_days r using (day)
    left join guest_days g using (day)
    left join account_days a using (day)
  ),
  -- weeks run Saturday to Friday, like the weekly leaderboard
  weekly as (
    select (r.day - ((extract(dow from r.day)::int + 1) % 7))::date as week,
           count(*) as started,
           count(*) filter (where r.finished_at is not null) as finished,
           count(distinct r.user_id) as players
    from public.runs r
    where r.day >= first_day - 7
    group by 1
  )
  select jsonb_build_object(
    'totals', jsonb_build_object(
      'guests', (select count(*) from auth.users where is_anonymous),
      'accounts', (select count(*) from auth.users where not is_anonymous),
      'usernames', (select count(*) from public.profiles where username is not null),
      'players', (select count(distinct user_id) from public.runs),
      'started', (select count(*) from public.runs),
      'finished', (select count(*) from public.runs where finished_at is not null),
      'perfect', (select count(*) from public.runs where finished_at is not null and solved = 6 and mistakes = 0 and hints = 0),
      'repeat_players', (select count(*) from (select user_id from public.runs group by user_id having count(*) > 1) x),
      'follows', (select count(*) from public.follows),
      'first_run', (select min(day) from public.runs)
    ),
    'daily', (select coalesce(jsonb_agg(to_jsonb(daily) order by day desc), '[]') from daily),
    'weekly', (select coalesce(jsonb_agg(to_jsonb(weekly) order by week desc), '[]') from weekly)
  ) into result;
  return result;
end $$;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.admin_overview(int) from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_overview(int) to authenticated;
