-- Theme hubs: recent puzzles from past days only (never today's or later),
-- optionally filtered by Lichess theme key and by daily slot.
create or replace function public.list_theme_puzzles(
  p_theme text default null,
  p_slot int default null,
  p_limit int default 24
)
returns table (day date, number int, idx int, fen text, setup text, rating int, themes text[])
language sql stable security definer set search_path = public as $$
  select d.day, d.number, (u.ord - 1)::int as idx, p.fen, p.moves[1] as setup, p.rating, p.themes
    from daily_sets d
    cross join lateral unnest(d.puzzle_ids) with ordinality as u(pid, ord)
    join puzzles p on p.id = u.pid
   where d.day < today_utc()
     and (p_theme is null or p.themes @> array[p_theme])
     and (p_slot is null or p.slot = p_slot)
   order by d.day desc, u.ord
   limit least(greatest(coalesce(p_limit, 24), 1), 100)
$$;

revoke execute on function public.list_theme_puzzles(text, int, int) from public;
grant execute on function public.list_theme_puzzles(text, int, int) to anon, authenticated;
