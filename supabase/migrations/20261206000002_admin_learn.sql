-- Owner numbers for Noob Mode: how far players get through the 28 levels.
-- Same owner check as admin_overview (is_admin()).

create or replace function public.admin_learn(p_days int default 90)
returns jsonb language plpgsql stable security definer set search_path = public, auth as $$
declare
  v_since timestamptz := now() - make_interval(days => least(greatest(p_days, 1), 3650));
  v_out jsonb;
begin
  if not is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;

  with lp as (
    select l.*, u.is_anonymous
      from learn_progress l join auth.users u on u.id = l.user_id
  ), started as (
    select user_id, bool_or(is_anonymous) as guest, min(first_done_at) as first_at, count(*) as levels
      from lp group by user_id
  ), levels as (
    select lesson, ord::int as ord,
           count(lp.user_id) as players,
           count(lp.user_id) filter (where lp.is_anonymous) as guests,
           round(avg(lp.stars), 2) as avg_stars,
           count(lp.user_id) filter (where lp.first_done_at >= v_since) as recent
      from unnest(_learn_lessons()) with ordinality as t(lesson, ord)
      left join lp on lp.lesson_id = t.lesson
     group by lesson, ord
  )
  select jsonb_build_object(
    'players', (select count(*) from started),
    'guests', (select count(*) from started where guest),
    'accounts', (select count(*) from started where not guest),
    'recentPlayers', (select count(*) from started where first_at >= v_since),
    -- guests who finished the free levels and are waiting at the account step
    'atGate', (select count(*) from started where guest and levels >= 2),
    -- accounts that went past the free levels
    'pastGate', (select count(*) from started where not guest and levels > 2),
    'finished', (select count(*) from started where levels >= array_length(_learn_lessons(), 1)),
    'levels', (select jsonb_agg(jsonb_build_object(
                 'lesson', lesson, 'players', players, 'guests', guests, 'avgStars', avg_stars, 'recent', recent)
                 order by ord) from levels)
  ) into v_out;
  return v_out;
end $$;

revoke execute on function public.admin_learn(int) from public, anon;
grant execute on function public.admin_learn(int) to authenticated;
