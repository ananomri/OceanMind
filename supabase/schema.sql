-- OceanMind Supabase schema for Surfrider Foundation Europe demo
-- Run this in the Supabase SQL Editor if using a live Postgres database.

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  city text,
  spot text,
  waterman_name text,
  date text,
  start_time text,
  end_time text,
  swimmers integer,
  nautical_users integer,
  boats_fishing integer,
  boats_leisure integer,
  boats_sail integer,
  products text[] not null default '{}',
  visible_pollution text[] not null default '{}',
  notes text,
  lat double precision,
  lng double precision
);

alter table public.sessions enable row level security;

create policy "Allow public select on sessions"
  on public.sessions for select
  using (true);

create policy "Allow public insert on sessions"
  on public.sessions for insert
  with check (true);
