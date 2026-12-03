-- freedailychesspuzzles: core schema
-- Puzzles come from the Lichess open database (CC0). Today's solutions never
-- leave the database: every move is checked by a security-definer function.

create extension if not exists citext;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.today_utc() returns date
language sql stable as $$ select (now() at time zone 'utc')::date $$;

-- ---------------------------------------------------------------------------
-- Puzzles and daily sets
-- ---------------------------------------------------------------------------
create table public.puzzles (
  id text primary key,
  fen text not null,
  moves text[] not null check (array_length(moves, 1) >= 2),
  rating int not null,
  rating_deviation int,
  popularity int,
  nb_plays int,
  themes text[] not null default '{}',
  game_url text,
  opening_tags text[] not null default '{}',
  slot smallint not null check (slot between 1 and 6)
);
alter table public.puzzles enable row level security;
-- No policies: clients never read puzzles directly.

create table public.daily_sets (
  day date primary key,
  number int not null unique,
  puzzle_ids text[] not null check (array_length(puzzle_ids, 1) = 6)
);
alter table public.daily_sets enable row level security;
create policy "past and present sets are public" on public.daily_sets
  for select using (day <= public.today_utc());

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username citext unique check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  country text check (country ~ '^[A-Z]{2}$'),
  current_streak int not null default 0,
  best_streak int not null default 0,
  last_played_day date,
  freezes smallint not null default 0,
  days_played int not null default 0,
  puzzles_solved int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles are public" on public.profiles for select using (true);
-- Writes go through set_profile().

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Runs: one per user per day, one row per puzzle
-- ---------------------------------------------------------------------------
create table public.runs (
  user_id uuid not null references auth.users on delete cascade,
  day date not null references public.daily_sets,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  total_ms int,
  solved smallint not null default 0,
  mistakes smallint not null default 0,
  hints smallint not null default 0,
  primary key (user_id, day)
);
create index runs_leaderboard on public.runs (day, solved desc, total_ms) where finished_at is not null;
alter table public.runs enable row level security;
create policy "own runs" on public.runs for select using (auth.uid() = user_id);

create table public.run_puzzles (
  user_id uuid not null,
  day date not null,
  idx smallint not null check (idx between 0 and 5),
  opened_at timestamptz not null default now(),
  finished_at timestamptz,
  ply smallint not null default 1,          -- moves applied so far (setup move = 1)
  mistakes smallint not null default 0,
  hints smallint not null default 0,
  revealed boolean not null default false,
  elapsed_ms int,
  primary key (user_id, day, idx),
  foreign key (user_id, day) references public.runs on delete cascade
);
alter table public.run_puzzles enable row level security;
create policy "own run puzzles" on public.run_puzzles for select using (auth.uid() = user_id);

-- Time penalties (ms), Zip-style
create or replace function public.penalty_ms(p_mistakes int, p_hints int, p_revealed boolean)
returns int language sql immutable as $$
  select p_mistakes * 10000 + p_hints * 15000 + case when p_revealed then 60000 else 0 end
$$;
