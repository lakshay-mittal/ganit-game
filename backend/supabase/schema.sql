-- Ganit Premier League — Supabase Schema & RLS Policies
-- Run this in your Supabase Dashboard -> SQL Editor

-- 1. Profiles table (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  avatar_url text,
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- 2. Matches table (every completed innings)
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode_key text not null check (mode_key in ('superover', 't5', 'endless')),
  runs integer not null check (runs >= 0),
  wickets integer not null check (wickets >= 0),
  balls_faced integer not null check (balls_faced >= 0),
  correct_count integer not null check (correct_count >= 0),
  boundaries integer not null check (boundaries >= 0),
  strike_rate integer not null check (strike_rate >= 0),
  accuracy integer not null check (accuracy >= 0 and accuracy <= 100),
  won boolean not null default false,
  played_at timestamptz default now()
);

alter table public.matches enable row level security;

create policy "Users can view their own matches"
  on public.matches for select
  using (auth.uid() = user_id);

create policy "Users can insert their own matches"
  on public.matches for insert
  with check (auth.uid() = user_id);

-- 3. User Best Scores table (fast lookup + public leaderboard)
create table if not exists public.user_best_scores (
  user_id uuid not null references auth.users(id) on delete cascade,
  mode_key text not null check (mode_key in ('superover', 't5', 'endless')),
  best_runs integer not null check (best_runs >= 0),
  best_sr integer not null default 0,
  updated_at timestamptz default now(),
  primary key (user_id, mode_key)
);

alter table public.user_best_scores enable row level security;

create policy "Best scores are viewable by everyone"
  on public.user_best_scores for select
  using (true);

create policy "Users can insert their own best scores"
  on public.user_best_scores for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own best scores"
  on public.user_best_scores for update
  using (auth.uid() = user_id);

-- 4. Index for fast leaderboard queries
create index if not exists idx_user_best_scores_leaderboard
  on public.user_best_scores (mode_key, best_runs desc, best_sr desc);

-- 5. Role grants for Supabase anon & authenticated API access
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.user_best_scores to anon, authenticated;
grant insert, update on public.profiles, public.user_best_scores to authenticated;
grant select, insert on public.matches to authenticated;

-- 6. Fast single-round-trip leaderboard RPC
create or replace function public.get_leaderboard(p_mode text)
returns table (
  user_id uuid,
  display_name text,
  best_runs integer,
  best_sr integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.user_id,
    coalesce(p.display_name, 'Player') as display_name,
    s.best_runs,
    s.best_sr
  from public.user_best_scores s
  left join public.profiles p on p.id = s.user_id
  where s.mode_key = p_mode
  order by s.best_runs desc, s.best_sr desc
  limit 10;
$$;

grant execute on function public.get_leaderboard(text) to anon, authenticated;

-- 7. One-time platform tour tracking (accounts + guest IP hashes)
alter table public.profiles
  add column if not exists tour_completed boolean not null default false;

create table if not exists public.guest_tours (
  ip_hash text primary key,
  completed_at timestamptz default now()
);

alter table public.guest_tours enable row level security;

create policy "Guest tour hashes are readable"
  on public.guest_tours for select
  using (true);

create policy "Guest tour hashes are insertable"
  on public.guest_tours for insert
  with check (true);

grant select, insert on public.guest_tours to anon, authenticated;
