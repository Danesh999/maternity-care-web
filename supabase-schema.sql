-- Optional Supabase PostgreSQL schema for Maternity Care
-- Run this in your Supabase SQL Editor, then set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
-- in Netlify Site Settings -> Environment Variables.

create table if not exists public.mc_store (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.mc_store enable row level security;
