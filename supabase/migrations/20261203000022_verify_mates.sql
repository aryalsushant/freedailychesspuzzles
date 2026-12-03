-- Alternative mates used to be accepted on the client's word (p_is_mate), so a
-- forged request could "solve" any mating puzzle's last move. Every legal
-- mating move is now stored per puzzle at seed time and checked here.
alter table public.puzzles add column if not exists alt_mates text[];

create or replace function public.play_move(p_idx int, p_uci text, p_is_mate boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_day date := today_utc();
  v_p puzzles;
  v_rp run_puzzles;
  v_len int;
  v_expected text;
  v_ok boolean;
  v_reply text;
  v_done boolean := false;
begin
  -- p_is_mate is kept for older clients and ignored.
  if v_uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  v_p := _today_puzzle(p_idx);
  if v_p.id is null then raise exception 'no set today' using errcode = 'P0002'; end if;
  select * into v_rp from run_puzzles
    where user_id = v_uid and day = v_day and idx = p_idx for update;
  if not found then raise exception 'puzzle not opened'; end if;
  if v_rp.finished_at is not null then
    return jsonb_build_object('correct', false, 'finished', true, 'state', _state_json(v_rp, v_p));
  end if;

  v_len := array_length(v_p.moves, 1);
  v_expected := v_p.moves[v_rp.ply + 1];
  v_ok := p_uci = v_expected
       or (p_uci, v_expected) in (('e1h1','e1g1'),('e1a1','e1c1'),('e8h8','e8g8'),('e8a8','e8c8'))
       or (v_rp.ply + 1 = v_len and p_uci = any(coalesce(v_p.alt_mates, '{}')));

  if not v_ok then
    update run_puzzles set mistakes = mistakes + 1
      where user_id = v_uid and day = v_day and idx = p_idx returning * into v_rp;
    return jsonb_build_object('correct', false, 'state', _state_json(v_rp, v_p));
  end if;

  if v_rp.ply + 1 >= v_len then
    update run_puzzles set ply = v_len
      where user_id = v_uid and day = v_day and idx = p_idx;
    perform _finish_puzzle(v_uid, v_day, p_idx);
    v_done := true;
  else
    v_reply := v_p.moves[v_rp.ply + 2];
    update run_puzzles set ply = ply + 2
      where user_id = v_uid and day = v_day and idx = p_idx;
  end if;

  select * into v_rp from run_puzzles where user_id = v_uid and day = v_day and idx = p_idx;
  return jsonb_build_object(
    'correct', true,
    'reply', v_reply,
    'done', v_done,
    'state', _state_json(v_rp, v_p)
  );
end $$;
