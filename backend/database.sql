-- Safe to run more than once.
-- Visitors can read artworks, site text, site images, menu items, and published pages.
-- Inquiries, the editor password, visit counts, and private settings stay closed.
-- The server writes with the secret key after the editor password check.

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

alter table public.inquiries add column if not exists answers jsonb not null default '{}'::jsonb;
alter table public.inquiries add column if not exists files jsonb not null default '[]'::jsonb;
alter table public.inquiries add column if not exists email_status text;
alter table public.inquiries add column if not exists email_error text;
alter table public.inquiries add column if not exists email_sent_at timestamptz;
alter table public.inquiries add column if not exists email_id text;

create table if not exists public.editor_access (
  id int primary key,
  password_hash text not null,
  token_version int not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists public.artworks (
  id text primary key,
  title text not null,
  medium text not null,
  year text not null,
  image_url text not null,
  alt text not null default '',
  width integer not null,
  height integer not null,
  crop_x real,
  crop_y real,
  crop_zoom real,
  album jsonb,
  sort_order integer not null default 0,
  visible boolean not null default true,
  picture_group text not null check (picture_group in ('portfolio', 'thesis')),
  home_focal boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_text (
  key text primary key,
  value text not null
);

create table if not exists public.site_images (
  key text primary key,
  image_url text not null default '',
  alt text not null default '',
  crop jsonb
);

create table if not exists public.menu_items (
  path text primary key,
  label text not null,
  parent text,
  sort_order integer not null default 0,
  visible boolean not null default true
);

create table if not exists public.site_settings (
  key text primary key,
  value text not null
);

create table if not exists public.visit_counts (
  key text primary key,
  count integer not null default 0
);

alter table public.pages enable row level security;
alter table public.inquiries enable row level security;
alter table public.editor_access enable row level security;
alter table public.artworks enable row level security;
alter table public.site_text enable row level security;
alter table public.site_images enable row level security;
alter table public.menu_items enable row level security;
alter table public.site_settings enable row level security;
alter table public.visit_counts enable row level security;

drop policy if exists "Anyone can read published pages" on public.pages;
create policy "Anyone can read published pages"
  on public.pages for select to anon, authenticated using (true);

drop policy if exists "Anyone can read visible artworks" on public.artworks;
create policy "Anyone can read visible artworks"
  on public.artworks for select to anon, authenticated using (visible = true);

drop policy if exists "Anyone can read site text" on public.site_text;
create policy "Anyone can read site text"
  on public.site_text for select to anon, authenticated using (true);

drop policy if exists "Anyone can read site images" on public.site_images;
create policy "Anyone can read site images"
  on public.site_images for select to anon, authenticated using (true);

drop policy if exists "Anyone can read visible menu items" on public.menu_items;
create policy "Anyone can read visible menu items"
  on public.menu_items for select to anon, authenticated using (visible = true);

grant select on public.pages to anon, authenticated;
grant select on public.artworks to anon, authenticated;
grant select on public.site_text to anon, authenticated;
grant select on public.site_images to anon, authenticated;
grant select on public.menu_items to anon, authenticated;

revoke all on public.inquiries from anon, authenticated;
revoke all on public.editor_access from anon, authenticated;
revoke all on public.site_settings from anon, authenticated;
revoke all on public.visit_counts from anon, authenticated;

create or replace function public.bump_visit(p_day text, p_page text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  total integer;
begin
  insert into public.visit_counts (key, count) values ('total', 1)
  on conflict (key) do update set count = public.visit_counts.count + 1;

  insert into public.visit_counts (key, count) values ('day:' || p_day, 1)
  on conflict (key) do update set count = public.visit_counts.count + 1;

  insert into public.visit_counts (key, count) values ('page:' || p_page, 1)
  on conflict (key) do update set count = public.visit_counts.count + 1;

  select count into total from public.visit_counts where key = 'total';
  return coalesce(total, 0);
end;
$$;

revoke all on function public.bump_visit(text, text) from public, anon, authenticated;

insert into storage.buckets (id, name, public)
values ('updates', 'updates', true)
on conflict (id) do update set public = excluded.public;

insert into storage.buckets (id, name, public)
values ('artwork', 'artwork', true)
on conflict (id) do update set public = excluded.public;

insert into storage.buckets (id, name, public)
values ('editor-access', 'editor-access', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('site', 'site', false)
on conflict (id) do nothing;

drop policy if exists "Anyone can view update pictures" on storage.objects;
create policy "Anyone can view update pictures"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'updates');

drop policy if exists "Anyone can view artwork pictures" on storage.objects;
create policy "Anyone can view artwork pictures"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'artwork');

notify pgrst, 'reload schema';
