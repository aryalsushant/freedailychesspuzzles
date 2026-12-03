-- Game API. All functions are security definer and validate the caller.

-- Public puzzle description (never includes the solution for today or later)
create or replace function public._puzzle_json(p public.puzzles, p_idx int, p_with_solution boolean)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'idx', p_idx,
    'id', p.id,
    'fen', p.fen,
    'setup', p.moves[1],
    'userMoves', (array_length(p.moves, 1)) / 2,
    'rating', p.rating,
    'themes', to_jsonb(p.themes),
    'openingTags', to_jsonb(p.opening_tags),
    'slot', p.slot,
    'gameUrl', case when p_with_solution then p.game_url end,
    'solution', case when p_with_solution then to_jsonb(p.moves[2:]) end
  )
$$;

-- get_daily(day): the set for a day. Solutions are included only for past days.
create or replace function public.get_daily(p_day date default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_day date := coalesce(p_day, today_utc());
  v_set daily_sets;
  v_past boolean;
  v_puzzles jsonb;
begin
  if v_day > today_utc() then
    raise exception 'set not available yet' using errcode = 'P0002';
  end if;
  select * into v_set from daily_sets where day = v_day;
  if not found then
    raise exception 'no set for %', v_day using errcode = 'P0002';
  end if;
  v_past := v_day < today_utc();
  select jsonb_agg(_puzzle_json(p, (u.ord - 1)::int, v_past) order by u.ord)
    into v_puzzles
    from unnest(v_set.puzzle_ids) with ordinality as u(pid, ord)
    join puzzles p on p.id = u.pid;
  return jsonb_build_object(
    'day', v_set.day,
    'number', v_set.number,
    'isToday', not v_past,
    'puzzles', v_puzzles,
    'serverNow', now()
  );
end $$;

-- Internal: the puzzle for (today, idx)
create or replace function public._today_puzzle(p_idx int) returns public.puzzles
language sql stable security definer set search_path = public as $$
  select p.* from daily_sets d join puzzles p on p.id = d.puzzle_ids[p_idx + 1]
  where d.day = today_utc()
$$;

create or replace function public._state_json(rp public.run_puzzles, p public.puzzles)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'idx', rp.idx,
    'ply', rp.ply,
    'played', to_jsonb(p.moves[1:rp.ply]),
    'mistakes', rp.mistakes,
    'hints', rp.hints,
    'revealed', rp.revealed,
    'finished', rp.finished_at is not null,
    'openedAt', rp.opened_at,
    'elapsedMs', rp.elapsed_ms,
    'penaltyMs', penalty_ms(rp.mistakes, rp.hints, rp.revealed),
    'solution', case when rp.finished_at is not null then to_jsonb(p.moves[2:]) end,
    'serverNow', now()
  )
$$;

-- my_run(): the caller's progress on today's set
create or replace function public.my_run()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_run runs;
  v_states jsonb;
begin
  if v_uid is null then return null; end if;
  select * into v_run from runs where user_id = v_uid and day = today_utc();
  if not found then return null; end if;
  select coalesce(jsonb_agg(_state_json(rp, p) order by rp.idx), '[]'::jsonb) into v_states
    from run_puzzles rp
    join daily_sets d on d.day = rp.day
    join puzzles p on p.id = d.puzzle_ids[rp.idx + 1]
    where rp.user_id = v_uid and rp.day = v_run.day;
  return jsonb_build_object(
    'day', v_run.day,
    'startedAt', v_run.started_at,
    'finishedAt', v_run.finished_at,
    'totalMs', v_run.total_ms,
    'solved', v_run.solved,
    'mistakes', v_run.mistakes,
    'hints', v_run.hints,
    'puzzles', v_states
  );
end $$;

-- open_puzzle(idx): starts the clock for a puzzle (idempotent)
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
  insert into runs (user_id, day) values (v_uid, v_day) on conflict do nothing;
  insert into run_puzzles (user_id, day, idx) values (v_uid, v_day, p_idx) on conflict do nothing;
  select * into v_rp from run_puzzles where user_id = v_uid and day = v_day and idx = p_idx;
  return _state_json(v_rp, v_p);
end $$;

-- Internal: close the run once all six puzzles are finished, update streaks
create or replace function public._maybe_finish_run(p_uid uuid, p_day date)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_done int;
  v_total int;
  v_solved int;
  v_mistakes int;
  v_hints int;
  v_prof profiles;
  v_gap int;
  v_streak int;
  v_freezes int;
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

  select * into v_prof from profiles where id = p_uid for update;
  v_streak := v_prof.current_streak;
  v_freezes := v_prof.freezes;
  if v_prof.last_played_day is null then
    v_streak := 1;
  elsif v_prof.last_played_day >= p_day then
    null; -- already counted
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
    last_played_day = greatest(coalesce(last_played_day, p_day), p_day),
    days_played = days_played + 1,
    puzzles_solved = puzzles_solved + v_solved
  where id = p_uid;
end $$;

-- Internal: mark a puzzle finished
create or replace function public._finish_puzzle(p_uid uuid, p_day date, p_idx int)
returns void language plpgsql security definer set search_path = public as $$
begin
  update run_puzzles
     set finished_at = now(),
         elapsed_ms = least(extract(epoch from (now() - opened_at)) * 1000, 2147483647)::int
   where user_id = p_uid and day = p_day and idx = p_idx and finished_at is null;
  perform _maybe_finish_run(p_uid, p_day);
end $$;

-- play_move(idx, uci, isMate): checks the solver's move.
-- isMate is the client's claim that the move delivers checkmate; Lichess accepts
-- any mate as a solution. We only honour it on the final move of a mating puzzle.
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
       or (p_is_mate and v_rp.ply + 1 = v_len and 'mate' = any(v_p.themes));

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

-- use_hint(idx, level): level 1 reveals the piece, level 2 the move
create or replace function public.use_hint(p_idx int, p_level int default 1)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_day date := today_utc();
  v_p puzzles;
  v_rp run_puzzles;
  v_expected text;
begin
  if v_uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  v_p := _today_puzzle(p_idx);
  update run_puzzles set hints = hints + 1
    where user_id = v_uid and day = v_day and idx = p_idx and finished_at is null
    returning * into v_rp;
  if not found then raise exception 'puzzle not active'; end if;
  v_expected := v_p.moves[v_rp.ply + 1];
  return jsonb_build_object(
    'from', substr(v_expected, 1, 2),
    'to', case when p_level >= 2 then substr(v_expected, 3, 2) end,
    'state', _state_json(v_rp, v_p)
  );
end $$;

-- reveal_solution(idx): gives up on a puzzle
create or replace function public.reveal_solution(p_idx int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_day date := today_utc();
  v_p puzzles;
  v_rp run_puzzles;
begin
  if v_uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  v_p := _today_puzzle(p_idx);
  update run_puzzles set revealed = true
    where user_id = v_uid and day = v_day and idx = p_idx and finished_at is null;
  if found then perform _finish_puzzle(v_uid, v_day, p_idx); end if;
  select * into v_rp from run_puzzles where user_id = v_uid and day = v_day and idx = p_idx;
  if not found then raise exception 'puzzle not opened'; end if;
  return _state_json(v_rp, v_p);
end $$;

-- Lock down: internal helpers are not callable by clients
revoke execute on function public._puzzle_json(public.puzzles, int, boolean) from public, anon, authenticated;
revoke execute on function public._today_puzzle(int) from public, anon, authenticated;
revoke execute on function public._state_json(public.run_puzzles, public.puzzles) from public, anon, authenticated;
revoke execute on function public._maybe_finish_run(uuid, date) from public, anon, authenticated;
revoke execute on function public._finish_puzzle(uuid, date, int) from public, anon, authenticated;
revoke execute on function public.open_puzzle(int) from public, anon;
revoke execute on function public.play_move(int, text, boolean) from public, anon;
revoke execute on function public.use_hint(int, int) from public, anon;
revoke execute on function public.reveal_solution(int) from public, anon;
grant execute on function public.get_daily(date) to anon, authenticated;
grant execute on function public.my_run() to authenticated;
grant execute on function public.open_puzzle(int) to authenticated;
grant execute on function public.play_move(int, text, boolean) to authenticated;
grant execute on function public.use_hint(int, int) to authenticated;
grant execute on function public.reveal_solution(int) to authenticated;
