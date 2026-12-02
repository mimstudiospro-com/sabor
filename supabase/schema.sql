-- ================= Sabor — schema (canonical copy) =================
--
-- Run ONCE in the MAIN mimstudiospro project's SQL editor (Lovable Cloud:
-- Database > Manage > SQL editor). Do NOT run this on any other project.
-- Idempotent: safe to run again (CREATE IF NOT EXISTS,
-- DROP POLICY IF EXISTS, CREATE OR REPLACE).
--
-- What this does: creates public.sabor_reviews, the table behind
-- sabor.mimstudiospro.com — Hiram's food review site for Fort Wayne —
-- plus public.sabor_top5_lists and public.sabor_top5_entries, the
-- tables behind the "Top 5" hub (ranked lists of five places, each
-- entry optionally linked to a full review). Reviews and lists are
-- written by the owner only (has_role admin, the same
-- gating the main site and GOAT Debate use); everyone else reads
-- published rows only. Reviews carry one English body (body_en).
-- Sabor is English-only (Hiram, Nov 26 2026: the only sites with
-- Spanish are CongHub and Lang).
--
-- What this does NOT do:
--   * It does NOT seed any reviews, lists, or entries. The tables
--     start empty on purpose: Hiram writes the first real review and
--     the first real Top 5 from the site. No restaurant,
--     dish, rating, ranking, or photo is invented here.
--   * It does NOT create any SECURITY DEFINER function for reads:
--     there are no tokens to hide, so plain RLS is enough.
--   * It does NOT touch the shared articles table or any other site.
--
-- Prerequisites (must already exist in the main project — they do):
--   * public.user_roles + public.has_role (migration 0001)
--   * auth.users (Supabase Auth) — Hiram's account is already an admin.
--
-- This file is the canonical copy for a fresh setup: its SQL body is
-- supabase/add-sabor-reviews.sql followed by
-- supabase/add-top5-lists.sql (comment lines stripped, the bodies are
-- identical). Run the two add-* files in the main project's editor
-- instead when the reviews table already exists. Keep all three in sync.

-- 1. Table ---------------------------------------------------------------
create table if not exists public.sabor_reviews (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  place_name text not null,
  place_type text not null check (place_type in ('restaurant', 'experience', 'discovery', 'recommendation')),
  cuisine text,
  area text,
  rating numeric not null check (rating >= 1 and rating <= 5 and rating * 2 = floor(rating * 2)),
  price_range text check (price_range is null or price_range in ('$', '$$', '$$$', '$$$$')),
  body_en text not null default '',
  cover_image_url text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  author_id uuid references auth.users (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sabor_reviews_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint sabor_reviews_place_name check (char_length(btrim(place_name)) between 1 and 120),
  constraint sabor_reviews_body_present check (char_length(btrim(body_en)) > 0)
);

create index if not exists sabor_reviews_status_idx on public.sabor_reviews (status, published_at desc);
create index if not exists sabor_reviews_place_type_idx on public.sabor_reviews (place_type);

-- Keep updated_at honest on every edit.
create or replace function public.sabor_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists sabor_reviews_updated_at on public.sabor_reviews;
create trigger sabor_reviews_updated_at
  before update on public.sabor_reviews
  for each row execute function public.sabor_set_updated_at();

-- 2. Row level security ----------------------------------------------------
alter table public.sabor_reviews enable row level security;

drop policy if exists "Anyone can read published reviews" on public.sabor_reviews;
create policy "Anyone can read published reviews" on public.sabor_reviews
  for select to anon, authenticated using (status = 'published');

drop policy if exists "Admins read all reviews" on public.sabor_reviews;
create policy "Admins read all reviews" on public.sabor_reviews
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Admins write reviews" on public.sabor_reviews;
create policy "Admins write reviews" on public.sabor_reviews
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Admins update reviews" on public.sabor_reviews;
create policy "Admins update reviews" on public.sabor_reviews
  for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Admins delete reviews" on public.sabor_reviews;
create policy "Admins delete reviews" on public.sabor_reviews
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- 3. Grants ---------------------------------------------------------------
-- Public read is limited by RLS to published rows; writes are
-- authenticated-only and gated by the admin policies above.
grant select on public.sabor_reviews to anon, authenticated;
grant insert, update, delete on public.sabor_reviews to authenticated;

-- Verification (run one at a time in the SQL editor):
-- select count(*) from public.sabor_reviews;        -- expect 0 (no seeded reviews)
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename = 'sabor_reviews'; -- expect 1 row, rowsecurity true
-- select policyname from pg_policies where schemaname = 'public' and tablename = 'sabor_reviews'; -- expect: Anyone can read published reviews, Admins read all reviews, Admins write reviews, Admins update reviews, Admins delete reviews
-- select has_table_privilege('anon', 'public.sabor_reviews', 'SELECT'); -- expect true (public read of published rows via RLS)

-- 1. Tables --------------------------------------------------------------
create table if not exists public.sabor_top5_lists (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  city text not null,
  food_type text not null,
  title text not null,
  blurb text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  author_id uuid references auth.users (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sabor_top5_lists_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint sabor_top5_lists_city check (char_length(btrim(city)) between 1 and 120),
  constraint sabor_top5_lists_food_type check (char_length(btrim(food_type)) between 1 and 120),
  constraint sabor_top5_lists_title check (char_length(btrim(title)) between 1 and 120)
);

create table if not exists public.sabor_top5_entries (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.sabor_top5_lists (id) on delete cascade,
  position int not null check (position between 1 and 5),
  place_name text not null,
  review_id uuid references public.sabor_reviews (id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sabor_top5_entries_list_position unique (list_id, position),
  constraint sabor_top5_entries_place_name check (char_length(btrim(place_name)) between 1 and 120),
  constraint sabor_top5_entries_note check (char_length(note) <= 500)
);

create index if not exists sabor_top5_lists_status_idx on public.sabor_top5_lists (status, published_at desc);
create index if not exists sabor_top5_entries_list_idx on public.sabor_top5_entries (list_id, position);

-- Keep updated_at honest on every edit (shared trigger function; the
-- same body lives in add-sabor-reviews.sql — CREATE OR REPLACE keeps
-- both files safe to run in either order).
create or replace function public.sabor_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists sabor_top5_lists_updated_at on public.sabor_top5_lists;
create trigger sabor_top5_lists_updated_at
  before update on public.sabor_top5_lists
  for each row execute function public.sabor_set_updated_at();

drop trigger if exists sabor_top5_entries_updated_at on public.sabor_top5_entries;
create trigger sabor_top5_entries_updated_at
  before update on public.sabor_top5_entries
  for each row execute function public.sabor_set_updated_at();

-- 2. Row level security ----------------------------------------------------
alter table public.sabor_top5_lists enable row level security;
alter table public.sabor_top5_entries enable row level security;

drop policy if exists "Anyone can read published Top 5 lists" on public.sabor_top5_lists;
create policy "Anyone can read published Top 5 lists" on public.sabor_top5_lists
  for select to anon, authenticated using (status = 'published');

drop policy if exists "Admins read all Top 5 lists" on public.sabor_top5_lists;
create policy "Admins read all Top 5 lists" on public.sabor_top5_lists
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Admins write Top 5 lists" on public.sabor_top5_lists;
create policy "Admins write Top 5 lists" on public.sabor_top5_lists
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Admins update Top 5 lists" on public.sabor_top5_lists;
create policy "Admins update Top 5 lists" on public.sabor_top5_lists
  for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Admins delete Top 5 lists" on public.sabor_top5_lists;
create policy "Admins delete Top 5 lists" on public.sabor_top5_lists
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Anyone can read entries of published Top 5 lists" on public.sabor_top5_entries;
create policy "Anyone can read entries of published Top 5 lists" on public.sabor_top5_entries
  for select to anon, authenticated using (
    exists (
      select 1 from public.sabor_top5_lists l
      where l.id = list_id and l.status = 'published'
    )
  );

drop policy if exists "Admins read all Top 5 entries" on public.sabor_top5_entries;
create policy "Admins read all Top 5 entries" on public.sabor_top5_entries
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Admins write Top 5 entries" on public.sabor_top5_entries;
create policy "Admins write Top 5 entries" on public.sabor_top5_entries
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Admins update Top 5 entries" on public.sabor_top5_entries;
create policy "Admins update Top 5 entries" on public.sabor_top5_entries
  for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Admins delete Top 5 entries" on public.sabor_top5_entries;
create policy "Admins delete Top 5 entries" on public.sabor_top5_entries
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- 3. Grants ---------------------------------------------------------------
-- Public read is limited by RLS to published lists and their entries;
-- writes are authenticated-only and gated by the admin policies above.
grant select on public.sabor_top5_lists to anon, authenticated;
grant insert, update, delete on public.sabor_top5_lists to authenticated;
grant select on public.sabor_top5_entries to anon, authenticated;
grant insert, update, delete on public.sabor_top5_entries to authenticated;

-- Verification (run one at a time in the SQL editor):
-- select count(*) from public.sabor_top5_lists;        -- expect 0 (no seeded lists)
-- select count(*) from public.sabor_top5_entries;      -- expect 0
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename in ('sabor_top5_lists', 'sabor_top5_entries'); -- expect 2 rows, rowsecurity true
-- select policyname from pg_policies where schemaname = 'public' and tablename = 'sabor_top5_lists'; -- expect: Anyone can read published Top 5 lists, Admins read all Top 5 lists, Admins write Top 5 lists, Admins update Top 5 lists, Admins delete Top 5 lists
-- select policyname from pg_policies where schemaname = 'public' and tablename = 'sabor_top5_entries'; -- expect: Anyone can read entries of published Top 5 lists, Admins read all Top 5 entries, Admins write Top 5 entries, Admins update Top 5 entries, Admins delete Top 5 entries
-- select has_table_privilege('anon', 'public.sabor_top5_lists', 'SELECT'); -- expect true (public read of published rows via RLS)
