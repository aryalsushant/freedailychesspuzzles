-- Puzzle days roll over at midnight UTC (6pm in US Central). Someone who plays on
-- back-to-back evenings in the US can land on UTC days two apart, which skipped a
-- day and reset their streak. Treat a one-day UTC gap as consecutive when the
-- previous play was less than 48 hours ago.

alter table public.profiles add column if not exists last_played_at timestamptz;

update public.profiles p
   set last_played_at = r.last_finished
  from (select user_id, max(finished_at) as last_finished
          from public.runs where finished_at is not null group by user_id) r
 where r.user_id = p.id and p.last_played_at is null;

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
    if v_gap = 1 and v_prof.last_played_at > now() - interval '48 hours' then
      v_gap := 0; -- consecutive in the player's evening, just across UTC midnight
    end if;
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
    last_played_day = greatest(coalesce(last_played_day, p_day), p_day),
    last_played_at = now()
  where id = p_uid;
end $$;

create or replace function public.live_streak(p profiles) returns int
language sql stable as $$
  select case
    when p.last_played_day is null then 0
    when today_utc() - p.last_played_day - 1 <= p.freezes then p.current_streak
    when today_utc() - p.last_played_day - 1 = 1
         and p.last_played_at > now() - interval '48 hours' then p.current_streak
    else 0 end
$$;
