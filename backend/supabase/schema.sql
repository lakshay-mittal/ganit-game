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

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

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

drop policy if exists "Users can view their own matches" on public.matches;
create policy "Users can view their own matches"
  on public.matches for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own matches" on public.matches;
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

drop policy if exists "Best scores are viewable by everyone" on public.user_best_scores;
create policy "Best scores are viewable by everyone"
  on public.user_best_scores for select
  using (true);

drop policy if exists "Users can insert their own best scores" on public.user_best_scores;
create policy "Users can insert their own best scores"
  on public.user_best_scores for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own best scores" on public.user_best_scores;
create policy "Users can update their own best scores"
  on public.user_best_scores for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Index for fast leaderboard queries
create index if not exists idx_user_best_scores_leaderboard
  on public.user_best_scores (mode_key, best_runs desc, best_sr desc);

-- 5. Role grants & table-level anti-tamper / payload bounds
grant usage on schema public to anon, authenticated;
revoke select on public.profiles from anon;
grant select on public.user_best_scores to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
revoke insert, update on public.user_best_scores from authenticated;
revoke insert on public.matches from authenticated;
grant select on public.matches to authenticated;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'chk_profiles_lengths') then
    alter table public.profiles add constraint chk_profiles_lengths check (
      (display_name is null or char_length(display_name) <= 60)
      and (phone is null or char_length(phone) <= 24)
      and (avatar_url is null or char_length(avatar_url) <= 65536)
    );
  end if;
  if not exists (select 1 from pg_constraint where conname = 'chk_profiles_formats') then
    alter table public.profiles add constraint chk_profiles_formats check (
      (avatar_url is null or avatar_url ~ '^https://' or avatar_url ~ '^data:image/(png|jpeg|webp);base64,')
      and (phone is null or phone ~ '^\+[0-9]{6,20}$')
    ) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'chk_best_scores_bounds') then
    alter table public.user_best_scores add constraint chk_best_scores_bounds check (
      best_runs >= 0
      and best_sr >= 0 and best_sr <= 600
      and (mode_key <> 'superover' or best_runs <= 27)
      and (mode_key <> 't5' or best_runs <= 100)
      and (mode_key <> 'endless' or best_runs <= 600)
    ) not valid;
  end if;
end $$;

create or replace function public.protect_profile_email()
returns trigger
language plpgsql
as $$
begin
  if current_setting('role', true) <> 'service_role' then
    new.email := old.email;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_email on public.profiles;
create trigger trg_protect_profile_email
  before update on public.profiles
  for each row
  execute function public.protect_profile_email();

-- 6. Fast single-round-trip leaderboard RPC
alter table public.profiles
  add column if not exists phone text;

drop function if exists public.get_leaderboard(text);
create or replace function public.get_leaderboard(p_mode text)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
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
    p.avatar_url,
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

drop policy if exists "Guest tour hashes are readable" on public.guest_tours;
create policy "Guest tour hashes are readable"
  on public.guest_tours for select
  using (true);

drop policy if exists "Guest tour hashes are insertable" on public.guest_tours;
create policy "Guest tour hashes are insertable"
  on public.guest_tours for insert
  with check (true);

revoke all on public.guest_tours from anon, authenticated;

create or replace function public.guest_tour_status(p_ip_hash text, p_mark boolean default false)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exists boolean := false;
begin
  if p_ip_hash is null or char_length(p_ip_hash) <> 64 then
    return false;
  end if;

  if p_mark then
    insert into public.guest_tours (ip_hash)
    values (p_ip_hash)
    on conflict (ip_hash) do nothing;
    return true;
  end if;

  select exists(
    select 1 from public.guest_tours where ip_hash = p_ip_hash
  ) into v_exists;
  return v_exists;
end;
$$;

grant execute on function public.guest_tour_status(text, boolean) to anon, authenticated;

-- 8. High-concurrency optimizations: atomic match+best upsert & match history index
create index if not exists idx_matches_user_played
  on public.matches (user_id, played_at desc);

create or replace function public.record_match_and_best(
  p_mode_key text,
  p_runs integer,
  p_wickets integer,
  p_balls_faced integer,
  p_correct_count integer,
  p_boundaries integer,
  p_strike_rate integer,
  p_accuracy integer,
  p_won boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_last_played timestamptz;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  -- Basic anti-bot cooldown: prevent rapid-fire fabricated match submissions (< 4s apart)
  select max(played_at) into v_last_played
  from public.matches
  where user_id = v_uid;

  if v_last_played is not null and now() - v_last_played < interval '4 seconds' then
    raise exception 'Submission cooldown active';
  end if;

  if p_runs < 0 or p_balls_faced < 0 or p_wickets < 0 or p_wickets > 3
     or p_correct_count < 0 or p_correct_count > p_balls_faced
     or p_boundaries < 0 or p_boundaries > p_correct_count
     or p_strike_rate < 0 or p_strike_rate > 600
     or p_accuracy < 0 or p_accuracy > 100
     or p_runs > (p_balls_faced * 6)
     or (p_mode_key = 'superover' and (p_balls_faced > 6 or p_runs > 27))
     or (p_mode_key = 't5' and (p_balls_faced > 30 or p_runs > 100))
     or (p_mode_key = 'endless' and p_runs > 600) then
    raise exception 'Invalid match metrics';
  end if;

  insert into public.matches (
    user_id, mode_key, runs, wickets, balls_faced,
    correct_count, boundaries, strike_rate, accuracy, won
  ) values (
    v_uid, p_mode_key, p_runs, p_wickets, p_balls_faced,
    p_correct_count, p_boundaries, p_strike_rate, p_accuracy, p_won
  );

  insert into public.user_best_scores (user_id, mode_key, best_runs, best_sr, updated_at)
  values (v_uid, p_mode_key, p_runs, p_strike_rate, now())
  on conflict (user_id, mode_key) do update
    set best_runs = greatest(public.user_best_scores.best_runs, excluded.best_runs),
        best_sr = case
          when excluded.best_runs > public.user_best_scores.best_runs then excluded.best_sr
          else public.user_best_scores.best_sr
        end,
        updated_at = now();
end;
$$;

grant execute on function public.record_match_and_best(text, integer, integer, integer, integer, integer, integer, integer, boolean) to authenticated;
