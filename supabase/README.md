-- Video Crown initial database schema
-- Run this entire file in Supabase SQL Editor.
-- Safe for client access only when RLS policies remain enabled.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled project',
  description text,
  status text not null default 'draft' check (status in ('draft','processing','completed','archived','failed')),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  name text not null,
  description text,
  visual_prompt text,
  reference_image_path text,
  consistency_notes text,
  outfit_variants jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.scripts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  title text not null default 'Untitled script',
  content text not null default '',
  version integer not null default 1 check (version > 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  generation_type text not null check (generation_type in ('text_to_video','image_to_video')),
  prompt text not null,
  status text not null default 'queued' check (status in ('queued','processing','completed','failed','cancelled')),
  provider text,
  model text,
  input_image_path text,
  output_video_path text,
  duration_seconds integer check (duration_seconds is null or duration_seconds > 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ledger is read-only to normal users. Credit changes must be performed by trusted server code.
create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null check (amount <> 0),
  reason text not null,
  reference_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists projects_user_created_idx on public.projects(user_id, created_at desc);
create index if not exists characters_user_idx on public.characters(user_id);
create index if not exists scripts_user_project_idx on public.scripts(user_id, project_id);
create index if not exists generations_user_created_idx on public.generations(user_id, created_at desc);
create index if not exists credit_transactions_user_created_idx on public.credit_transactions(user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.characters enable row level security;
alter table public.scripts enable row level security;
alter table public.generations enable row level security;
alter table public.credit_transactions enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Users manage own projects" on public.projects;
create policy "Users manage own projects" on public.projects
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own characters" on public.characters;
create policy "Users manage own characters" on public.characters
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own scripts" on public.scripts;
create policy "Users manage own scripts" on public.scripts
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own generations" on public.generations;
create policy "Users manage own generations" on public.generations
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users can read own credit transactions" on public.credit_transactions;
create policy "Users can read own credit transactions" on public.credit_transactions
  for select to authenticated using (auth.uid() = user_id);

-- Create a private bucket for reference images and generated video assets.
insert into storage.buckets (id, name, public)
values ('video-crown-assets', 'video-crown-assets', false)
on conflict (id) do nothing;

drop policy if exists "Users read own Video Crown assets" on storage.objects;
create policy "Users read own Video Crown assets" on storage.objects
  for select to authenticated
  using (bucket_id = 'video-crown-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users upload own Video Crown assets" on storage.objects;
create policy "Users upload own Video Crown assets" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'video-crown-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users update own Video Crown assets" on storage.objects;
create policy "Users update own Video Crown assets" on storage.objects
  for update to authenticated
  using (bucket_id = 'video-crown-assets' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'video-crown-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users delete own Video Crown assets" on storage.objects;
create policy "Users delete own Video Crown assets" on storage.objects
  for delete to authenticated
  using (bucket_id = 'video-crown-assets' and (storage.foldername(name))[1] = auth.uid()::text);

-- Automatically create a profile after a new Auth user signs up.
create or replace function public.handle_new_video_crown_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_video_crown_auth_user_created on auth.users;
create trigger on_video_crown_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_video_crown_user();
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE'
ORDER BY table_name;
