-- Noob Mode: saved progress through the levels, and levels count toward the streak.
--
-- A level finished for the first time credits today's streak, through the same
-- rules as a finished daily set (one credit per UTC day, freezes fill gaps,
-- a freeze earned every 5 days). Replaying a level does not.
-- Guests (anonymous sessions) can save the first two levels; after that the
-- app asks for an account. Signing up keeps the user id, so nothing is lost.

-- ---------------------------------------------------------------------------
-- The level ids the app ships. Keep in step with src/lib/learn/curriculum
-- (a unit test compares the two). Ids never change once shipped.
-- ---------------------------------------------------------------------------
create or replace function public._learn_lessons() returns text[]
language sql immutable as $$
  select array[
    'board', 'turns',
    'pawn', 'knight',
    'bishop', 'rook', 'queen', 'king',
    'setup', 'captures', 'values', 'safety',
    'check', 'escape', 'checkmate', 'draws',
    'castling', 'promotion', 'en-passant',
    'forks', 'pins', 'mate-in-one', 'queen-mate', 'rook-mate',
    'opening', 'traps', 'notation', 'first-game'
  ]::text[]
$$;

create table public.learn_progress (
  user_id uuid not null references auth.users on delete cascade,
  lesson_id text not null,
  stars smallint not null check (stars between 1 and 3),
  first_done_at timestamptz not null default now(),
  last_done_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
alter table public.learn_progress enable row level security;
create policy "own learn progress" on public.learn_progress for select using (auth.uid() = user_id);
-- Writes go through complete_lesson() and import_learn_progress().

-- ---------------------------------------------------------------------------
-- Streak credit, shared by the daily set and Noob Mode
-- ---------------------------------------------------------------------------
create or replace function public._credit_streak(p_uid uuid, p_day date)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_prof profiles;
  v_gap int;
  v_streak int;
  v_freezes int;
begin
  select * into v_prof from profiles where id = p_uid for update;
  if not found then return; end if;
  v_streak := v_prof.current_streak;
  v_freezes := v_prof.freezes;
  if v_prof.last_played_day is null then
    v_streak := 1;
  elsif v_prof.last_played_day >= p_day then
    return; -- today already counted
  else
    v_gap := p_day - v_prof.last_played_day - 1;
    if v_gap = 0 then
      v_streak := v_streak + 1;
    elsif v_gap <= v_freezes then
      v_freezes := v_freezes - v_gap;
      v_streak := v_streak + 1;
    else
      v_streak := 1;
    end if;
  end if;
  -- earn a streak freeze every 5 days, hold at most 2
  if v_streak > v_prof.current_streak and v_streak % 5 = 0 then
    v_freezes := least(v_freezes + 1, 2);
  end if;
  update profiles set
    current_streak = v_streak,
    best_streak = greatest(best_streak, v_streak),
    freezes = v_freezes,
    last_played_day = greatest(coalesce(last_played_day, p_day), p_day)
  where id = p_uid;
end $$;

-- The daily set now credits the streak through _credit_streak; the rest is unchanged.
create or replace function public._maybe_finish_run(p_uid uuid, p_day date)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_done int;
  v_total int;
  v_solved int;
  v_mistakes int;
  v_hints int;
begin
  select count(*) filter (where finished_at is not null),
         sum(elapsed_ms + penalty_ms(mistakes, hints, revealed)),
         count(*) filter (where finished_at is not null and not revealed),
         sum(mistakes), sum(hints)
    into v_done, v_total, v_solved, v_mistakes, v_hints
    from run_puzzles where user_id = p_uid and day = p_day;

  update runs set solved = v_solved, mistakes = v_mistakes, hints = v_hints
    where user_id = p_uid and day = p_day;

  if v_done < 6 then return; end if;

  update runs set finished_at = now(), total_ms = v_total
    where user_id = p_uid and day = p_day and finished_at is null;
  if not found then return; end if;

  perform _credit_streak(p_uid, p_day);
  update profiles set
    days_played = days_played + 1,
    puzzles_solved = puzzles_solved + v_solved
  where id = p_uid;
end $$;

-- ---------------------------------------------------------------------------
-- Client API
-- ---------------------------------------------------------------------------

-- my_learn_progress(): the caller's finished levels
create or replace function public.my_learn_progress()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'lesson', lesson_id, 'stars', stars, 'firstDoneAt', first_done_at, 'lastDoneAt', last_done_at)
           order by first_done_at), '[]'::jsonb)
    from learn_progress where user_id = auth.uid()
$$;

-- complete_lesson(lesson, stars): saves a finished level; a new one credits today's streak
create or replace function public.complete_lesson(p_lesson text, p_stars int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_anon boolean;
  v_new boolean;
  v_prof profiles;
begin
  if v_uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if not (p_lesson = any(_learn_lessons())) then raise exception 'unknown lesson' using errcode = '22023'; end if;
  select coalesce(is_anonymous, false) into v_anon from auth.users where id = v_uid;
  v_new := not exists (select 1 from learn_progress where user_id = v_uid and lesson_id = p_lesson);
  if v_anon and v_new and (select count(*) from learn_progress where user_id = v_uid) >= 2 then
    raise exception 'account needed' using errcode = '42501';
  end if;

  insert into learn_progress (user_id, lesson_id, stars)
    values (v_uid, p_lesson, least(greatest(p_stars, 1), 3))
  on conflict (user_id, lesson_id) do update
    set stars = greatest(learn_progress.stars, excluded.stars), last_done_at = now();

  if v_new then perform _credit_streak(v_uid, today_utc()); end if;

  select * into v_prof from profiles where id = v_uid;
  return jsonb_build_object('new', v_new, 'streak', live_streak(v_prof), 'lastPlayedDay', v_prof.last_played_day);
end $$;

-- import_learn_progress(items): merges levels done on this device into an account
-- (after signing in to an existing one). Never credits the streak.
create or replace function public.import_learn_progress(p_items jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_n int;
begin
  if v_uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if exists (select 1 from auth.users where id = v_uid and is_anonymous) then
    raise exception 'account needed' using errcode = '42501';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 64 then
    raise exception 'bad items' using errcode = '22023';
  end if;
  with items as (
    select distinct on (i->>'lesson') i->>'lesson' as lesson,
           least(greatest(coalesce((i->>'stars')::int, 1), 1), 3) as stars
      from jsonb_array_elements(p_items) i
     where i->>'lesson' = any(_learn_lessons())
     order by i->>'lesson', (i->>'stars')::int desc
  ), ins as (
    insert into learn_progress (user_id, lesson_id, stars)
      select v_uid, lesson, stars from items
    on conflict (user_id, lesson_id) do update
      set stars = greatest(learn_progress.stars, excluded.stars)
    returning 1
  )
  select count(*) into v_n from ins;
  return v_n;
end $$;

revoke execute on function public._learn_lessons() from public, anon, authenticated;
revoke execute on function public._credit_streak(uuid, date) from public, anon, authenticated;
revoke execute on function public._maybe_finish_run(uuid, date) from public, anon, authenticated;
revoke execute on function public.my_learn_progress() from public, anon;
revoke execute on function public.complete_lesson(text, int) from public, anon;
revoke execute on function public.import_learn_progress(jsonb) from public, anon;
grant execute on function public.my_learn_progress() to authenticated;
grant execute on function public.complete_lesson(text, int) to authenticated;
grant execute on function public.import_learn_progress(jsonb) to authenticated;
