-- Paste this into the Supabase SQL editor once, before publishing pages or saving inquiries.
--
-- pages stores the text and layout of Home, About, Portfolio, and Inquiries.
-- inquiries stores messages sent from the inquiries form.
--
-- Visitors read published pages with the publishable key.
-- That key uses the database role named anon, which is why the policy below says anon.
-- The server uses the secret key, which is allowed to write pages and inquiries.

create table if not exists public.pages (
  path text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.pages enable row level security;
alter table public.inquiries enable row level security;

drop policy if exists "Anyone can read published pages" on public.pages;

create policy "Anyone can read published pages"
  on public.pages
  for select
  to anon, authenticated
  using (true);

grant select on public.pages to anon, authenticated;
