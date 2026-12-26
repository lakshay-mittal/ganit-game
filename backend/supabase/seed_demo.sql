-- Ganit Premier League — Realistic Demo Leaderboard Seed
-- Run this in Supabase Dashboard -> SQL Editor

begin;

-- Clear previous demo users/scores (cascades to profiles & user_best_scores)
delete from auth.users
where email like '%@demo.gpl';

insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
values
  -- Super Over specialists
  ('11111111-1111-4111-8111-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'aarav.sharma@demo.gpl',    now(), '{"full_name":"Aarav Sharma"}'::jsonb,    now(), now()),
  ('11111111-1111-4111-8111-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'meera.menon@demo.gpl',     now(), '{"full_name":"Meera Menon"}'::jsonb,     now(), now()),
  ('11111111-1111-4111-8111-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ishaan.kapoor@demo.gpl',   now(), '{"full_name":"Ishaan Kapoor"}'::jsonb,   now(), now()),
  ('11111111-1111-4111-8111-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'diya.nair@demo.gpl',       now(), '{"full_name":"Diya Nair"}'::jsonb,       now(), now()),
  ('11111111-1111-4111-8111-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'siddharth.joshi@demo.gpl', now(), '{"full_name":"Siddharth Joshi"}'::jsonb, now(), now()),
  ('11111111-1111-4111-8111-000000000006', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'tara.bose@demo.gpl',       now(), '{"full_name":"Tara Bose"}'::jsonb,       now(), now()),

  -- T5 Chase leaders
  ('11111111-1111-4111-8111-000000000007', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'pratham.desai@demo.gpl',   now(), '{"full_name":"Pratham Desai"}'::jsonb,   now(), now()),
  ('11111111-1111-4111-8111-000000000008', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ananya.iyer@demo.gpl',     now(), '{"full_name":"Ananya Iyer"}'::jsonb,     now(), now()),
  ('11111111-1111-4111-8111-000000000009', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rohan.verma@demo.gpl',     now(), '{"full_name":"Rohan Verma"}'::jsonb,     now(), now()),
  ('11111111-1111-4111-8111-000000000010', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'kavya.reddy@demo.gpl',     now(), '{"full_name":"Kavya Reddy"}'::jsonb,     now(), now()),

  -- Net Practice marathoners
  ('11111111-1111-4111-8111-000000000011', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'vikram.rao@demo.gpl',      now(), '{"full_name":"Vikram Rao"}'::jsonb,      now(), now()),
  ('11111111-1111-4111-8111-000000000012', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sneha.kulkarni@demo.gpl',  now(), '{"full_name":"Sneha Kulkarni"}'::jsonb,  now(), now()),
  ('11111111-1111-4111-8111-000000000013', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'kabir.malhotra@demo.gpl',  now(), '{"full_name":"Kabir Malhotra"}'::jsonb,  now(), now()),
  ('11111111-1111-4111-8111-000000000014', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'neha.chawla@demo.gpl',     now(), '{"full_name":"Neha Chawla"}'::jsonb,     now(), now()),
  ('11111111-1111-4111-8111-000000000015', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'arjun.patel@demo.gpl',     now(), '{"full_name":"Arjun Patel"}'::jsonb,     now(), now())
on conflict (id) do nothing;

insert into public.profiles (id, email, display_name, updated_at)
values
  ('11111111-1111-4111-8111-000000000001', 'aarav.sharma@demo.gpl',    'Aarav Sharma',    now()),
  ('11111111-1111-4111-8111-000000000002', 'meera.menon@demo.gpl',     'Meera Menon',     now()),
  ('11111111-1111-4111-8111-000000000003', 'ishaan.kapoor@demo.gpl',   'Ishaan Kapoor',   now()),
  ('11111111-1111-4111-8111-000000000004', 'diya.nair@demo.gpl',       'Diya Nair',       now()),
  ('11111111-1111-4111-8111-000000000005', 'siddharth.joshi@demo.gpl', 'Siddharth Joshi', now()),
  ('11111111-1111-4111-8111-000000000006', 'tara.bose@demo.gpl',       'Tara Bose',       now()),
  ('11111111-1111-4111-8111-000000000007', 'pratham.desai@demo.gpl',   'Pratham Desai',   now()),
  ('11111111-1111-4111-8111-000000000008', 'ananya.iyer@demo.gpl',     'Ananya Iyer',     now()),
  ('11111111-1111-4111-8111-000000000009', 'rohan.verma@demo.gpl',     'Rohan Verma',     now()),
  ('11111111-1111-4111-8111-000000000010', 'kavya.reddy@demo.gpl',     'Kavya Reddy',     now()),
  ('11111111-1111-4111-8111-000000000011', 'vikram.rao@demo.gpl',      'Vikram Rao',      now()),
  ('11111111-1111-4111-8111-000000000012', 'sneha.kulkarni@demo.gpl',  'Sneha Kulkarni',  now()),
  ('11111111-1111-4111-8111-000000000013', 'kabir.malhotra@demo.gpl',  'Kabir Malhotra',  now()),
  ('11111111-1111-4111-8111-000000000014', 'neha.chawla@demo.gpl',     'Neha Chawla',     now()),
  ('11111111-1111-4111-8111-000000000015', 'arjun.patel@demo.gpl',     'Arjun Patel',     now())
on conflict (id) do update set display_name = excluded.display_name;

insert into public.user_best_scores (user_id, mode_key, best_runs, best_sr, updated_at)
values
  -- Super Over (target 22 -> max possible score is 21 + 6 = 27)
  ('11111111-1111-4111-8111-000000000001', 'superover', 27, 540, now()),
  ('11111111-1111-4111-8111-000000000002', 'superover', 26, 520, now()),
  ('11111111-1111-4111-8111-000000000003', 'superover', 25, 500, now()),
  ('11111111-1111-4111-8111-000000000004', 'superover', 24, 400, now()),
  ('11111111-1111-4111-8111-000000000005', 'superover', 22, 367, now()),
  ('11111111-1111-4111-8111-000000000006', 'superover', 19, 317, now()),

  -- T5 Chase (target 95 -> max possible score is 94 + 6 = 100)
  ('11111111-1111-4111-8111-000000000004', 't5', 100, 455, now()),
  ('11111111-1111-4111-8111-000000000007', 't5',  99, 430, now()),
  ('11111111-1111-4111-8111-000000000008', 't5',  98, 392, now()),
  ('11111111-1111-4111-8111-000000000009', 't5',  96, 369, now()),
  ('11111111-1111-4111-8111-000000000010', 't5',  95, 339, now()),
  ('11111111-1111-4111-8111-000000000002', 't5',  92, 307, now()),

  -- Net Practice (unlimited balls)
  ('11111111-1111-4111-8111-000000000011', 'endless', 246, 410, now()),
  ('11111111-1111-4111-8111-000000000012', 'endless', 208, 378, now()),
  ('11111111-1111-4111-8111-000000000013', 'endless', 174, 348, now()),
  ('11111111-1111-4111-8111-000000000014', 'endless', 148, 322, now()),
  ('11111111-1111-4111-8111-000000000015', 'endless', 126, 293, now()),
  ('11111111-1111-4111-8111-000000000007', 'endless', 104, 267, now())
on conflict (user_id, mode_key) do update
  set best_runs = excluded.best_runs,
      best_sr = excluded.best_sr,
      updated_at = now();

commit;
