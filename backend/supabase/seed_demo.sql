-- Ganit Premier League — Demo Leaderboard Seed
-- Run this in Supabase Dashboard -> SQL Editor

begin;

insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
values
  ('11111111-1111-4111-8111-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'aarav.sharma@demo.gpl',   now(), '{"full_name":"Aarav Sharma"}'::jsonb,   now(), now()),
  ('11111111-1111-4111-8111-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'diya.nair@demo.gpl',      now(), '{"full_name":"Diya Nair"}'::jsonb,      now(), now()),
  ('11111111-1111-4111-8111-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rohan.verma@demo.gpl',    now(), '{"full_name":"Rohan Verma"}'::jsonb,    now(), now()),
  ('11111111-1111-4111-8111-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ananya.iyer@demo.gpl',    now(), '{"full_name":"Ananya Iyer"}'::jsonb,    now(), now()),
  ('11111111-1111-4111-8111-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'kabir.malhotra@demo.gpl', now(), '{"full_name":"Kabir Malhotra"}'::jsonb, now(), now()),
  ('11111111-1111-4111-8111-000000000006', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sneha.kulkarni@demo.gpl', now(), '{"full_name":"Sneha Kulkarni"}'::jsonb, now(), now())
on conflict (id) do nothing;

insert into public.profiles (id, email, display_name, updated_at)
values
  ('11111111-1111-4111-8111-000000000001', 'aarav.sharma@demo.gpl',   'Aarav Sharma',   now()),
  ('11111111-1111-4111-8111-000000000002', 'diya.nair@demo.gpl',      'Diya Nair',      now()),
  ('11111111-1111-4111-8111-000000000003', 'rohan.verma@demo.gpl',    'Rohan Verma',    now()),
  ('11111111-1111-4111-8111-000000000004', 'ananya.iyer@demo.gpl',    'Ananya Iyer',    now()),
  ('11111111-1111-4111-8111-000000000005', 'kabir.malhotra@demo.gpl', 'Kabir Malhotra', now()),
  ('11111111-1111-4111-8111-000000000006', 'sneha.kulkarni@demo.gpl', 'Sneha Kulkarni', now())
on conflict (id) do update set display_name = excluded.display_name;

insert into public.user_best_scores (user_id, mode_key, best_runs, best_sr, updated_at)
values
  ('11111111-1111-4111-8111-000000000001', 'superover', 32, 533, now()),
  ('11111111-1111-4111-8111-000000000002', 'superover', 28, 467, now()),
  ('11111111-1111-4111-8111-000000000003', 'superover', 26, 433, now()),
  ('11111111-1111-4111-8111-000000000004', 'superover', 24, 400, now()),
  ('11111111-1111-4111-8111-000000000005', 'superover', 22, 367, now()),
  ('11111111-1111-4111-8111-000000000006', 'superover', 18, 300, now()),
  ('11111111-1111-4111-8111-000000000001', 't5', 128, 427, now()),
  ('11111111-1111-4111-8111-000000000002', 't5', 114, 380, now()),
  ('11111111-1111-4111-8111-000000000003', 't5', 102, 340, now()),
  ('11111111-1111-4111-8111-000000000004', 't5',  98, 327, now()),
  ('11111111-1111-4111-8111-000000000005', 't5',  91, 303, now()),
  ('11111111-1111-4111-8111-000000000006', 't5',  84, 280, now()),
  ('11111111-1111-4111-8111-000000000001', 'endless', 214, 382, now()),
  ('11111111-1111-4111-8111-000000000002', 'endless', 186, 358, now()),
  ('11111111-1111-4111-8111-000000000003', 'endless', 152, 323, now()),
  ('11111111-1111-4111-8111-000000000004', 'endless', 134, 305, now()),
  ('11111111-1111-4111-8111-000000000005', 'endless', 112, 280, now()),
  ('11111111-1111-4111-8111-000000000006', 'endless',  96, 253, now())
on conflict (user_id, mode_key) do nothing;

commit;
