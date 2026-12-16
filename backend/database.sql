-- Paste this whole file into the Supabase SQL editor and run it once.
--
-- pages stores every page the editor publishes, including the menu (path /__menu).
-- inquiries stores messages sent from the inquiries form.
-- editor_access can store the editor password hash. The password already lives in
-- Storage as a private file, so this script does not write a password.
-- The updates bucket stores pictures added in the editor.
--
-- Visitors read published pages with the publishable key.
-- That key uses the database role named anon, which is why the policy below says anon.
-- The server uses the secret key, which is allowed to write pages, inquiries, and files.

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

create table if not exists public.editor_access (
  id int primary key,
  password_hash text not null,
  token_version int not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.pages enable row level security;
alter table public.inquiries enable row level security;
alter table public.editor_access enable row level security;

drop policy if exists "Anyone can read published pages" on public.pages;

create policy "Anyone can read published pages"
  on public.pages
  for select
  to anon, authenticated
  using (true);

grant select on public.pages to anon, authenticated;
revoke all on public.editor_access from anon, authenticated;
revoke all on public.inquiries from anon, authenticated;

insert into storage.buckets (id, name, public)
values ('updates', 'updates', true)
on conflict (id) do update set public = excluded.public;

insert into storage.buckets (id, name, public)
values ('editor-access', 'editor-access', false)
on conflict (id) do nothing;

drop policy if exists "Anyone can view update pictures" on storage.objects;

create policy "Anyone can view update pictures"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'updates');

notify pgrst, 'reload schema';
