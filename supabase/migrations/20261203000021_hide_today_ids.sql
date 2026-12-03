-- Today's puzzles must not expose their Lichess id: lichess.org/training/{id}
-- shows the solution. Past days keep the id (their solution is public anyway).
create or replace function public._puzzle_json(p public.puzzles, p_idx int, p_with_solution boolean)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'idx', p_idx,
    'id', case when p_with_solution then p.id else 'today-' || p_idx end,
    'fen', p.fen,
    'setup', p.moves[1],
    'userMoves', (array_length(p.moves, 1)) / 2,
    'rating', p.rating,
    'themes', case when p_with_solution then to_jsonb(p.themes) else '[]'::jsonb end,
    'openingTags', case when p_with_solution then to_jsonb(p.opening_tags) else '[]'::jsonb end,
    'slot', p.slot,
    'gameUrl', case when p_with_solution then p.game_url end,
    'solution', case when p_with_solution then to_jsonb(p.moves[2:]) end
  )
$$;
revoke execute on function public._puzzle_json(public.puzzles, int, boolean) from public, anon, authenticated;

-- Themes for today's puzzles are revealed once the caller has finished them.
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
    'themes', case when rp.finished_at is not null then to_jsonb(p.themes) end,
    'serverNow', now()
  )
$$;
revoke execute on function public._state_json(public.run_puzzles, public.puzzles) from public, anon, authenticated;
