-- Ganit Premier League — Demo Leaderboard Seed
-- Run this once in Supabase Dashboard -> SQL Editor

with demo_players (id, email, display_name, so_runs, so_sr, t5_runs, t5_sr, end_runs, end_sr) as (
  values
    ('11111111-1111-4111-8111-000000000001'::uuid, 'aarav.sharma@demo.gpl',   'Aarav Sharma',    32, 533, 128, 427, 214, 382),
    ('11111111-1111-4111-8111-000000000002'::uuid, 'diya.nair@demo.gpl',      'Diya Nair',       28, 467, 114, 380, 186, 358),
    ('11111111-1111-4111-8111-000000000003'::uuid, 'rohan.verma@demo.gpl',    'Rohan Verma',     26, 433, 102, 340, 152, 323),
    ('11111111-1111-4111-8111-000000000004'::uuid, 'ananya.iyer@demo.gpl',    'Ananya Iyer',     24, 400,  98, 327, 134, 305),
    ('11111111-1111-4111-8111-000000000005'::uuid, 'kabir.malhotra@demo.gpl', 'Kabir Malhotra',  22, 367,  91, 303, 112, 280),
    ('11111111-1111-4111-8111-000000000006'::uuid, 'sneha.kulkarni@demo.gpl', 'Sneha Kulkarni',  18, 300,  84, 280,  96, 253)
),
ins_auth as (
  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
  select
    id,
    '00000000-0000-0000-0000-000000000000'::uuid,
    'authenticated',
    'authenticated',
    email,
    now(),
    jsonb_build_object('full_name', display_name),
    now(),
    now()
  from demo_players
  on conflict (id) do nothing
),
ins_profiles as (
  insert into public.profiles (id, email, display_name, updated_at)
  select id, email, display_name, now()
  from demo_players
  on conflict (id) do update set display_name = excluded.display_name
)
insert into public.user_best_scores (user_id, mode_key, best_runs, best_sr, updated_at)
select id, 'superover', so_runs, so_sr, now() from demo_players
union all
select id, 't5', t5_runs, t5_sr, now() from demo_players
union all
select id, 'endless', end_runs, end_sr, now() from demo_players
on conflict (user_id, mode_key) do nothing;
