-- Puzzles are played in order: a puzzle can only be opened for the first time
-- once the one before it is finished. Puzzles already opened stay reachable,
-- so runs started before this change aren't locked out.
create or replace function public.open_puzzle(p_idx int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_day date := today_utc();
  v_p puzzles;
  v_rp run_puzzles;
begin
  if v_uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if p_idx not between 0 and 5 then raise exception 'bad index'; end if;
  v_p := _today_puzzle(p_idx);
  if v_p.id is null then raise exception 'no set today' using errcode = 'P0002'; end if;
  select * into v_rp from run_puzzles where user_id = v_uid and day = v_day and idx = p_idx;
  if not found then
    if p_idx > 0 and not exists (
      select 1 from run_puzzles
       where user_id = v_uid and day = v_day and idx = p_idx - 1 and finished_at is not null
    ) then
      raise exception 'Finish puzzle % first', p_idx using errcode = 'P0001';
    end if;
    insert into runs (user_id, day) values (v_uid, v_day) on conflict do nothing;
    insert into run_puzzles (user_id, day, idx) values (v_uid, v_day, p_idx) on conflict do nothing;
    select * into v_rp from run_puzzles where user_id = v_uid and day = v_day and idx = p_idx;
  end if;
  return _state_json(v_rp, v_p);
end $$;
revoke execute on function public.open_puzzle(int) from public, anon;
grant execute on function public.open_puzzle(int) to authenticated;
