-- MOOD: instalación completa (4 migraciones en orden). Seguro de ejecutar: solo añade.

-- ===== supabase/migrations/20261209000000_init.sql =====
-- MOOD — initial schema
-- Every private table is protected with Row Level Security: a user can only read and write their own rows.

create extension if not exists "pgcrypto";

-- Shared enums ---------------------------------------------------------------
do $$ begin
  create type public.content_category as enum ('music', 'movies', 'series', 'books');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.content_kind as enum ('track', 'album', 'artist', 'movie', 'tv', 'book');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.content_provider as enum ('deezer', 'tmdb', 'tvmaze', 'wikidata', 'gbooks', 'openlibrary');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.rating_value as enum ('love', 'like', 'dislike');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.mood_id as enum ('happy', 'nostalgic', 'romantic', 'melancholic', 'relaxed', 'motivated', 'mysterious', 'dreamy', 'adventurous', 'reflective');
exception when duplicate_object then null; end $$;

-- updated_at helper ----------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- profiles -------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  avatar_url text check (avatar_url is null or avatar_url ~ '^https://'),
  bio text check (char_length(bio) <= 280),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- user_preferences: onboarding answers (categories, genres, themes, languages) --
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  categories public.content_category[] not null default '{}',
  genres text[] not null default '{}' check (cardinality(genres) <= 60),
  themes text[] not null default '{}' check (cardinality(themes) <= 40),
  languages text[] not null default '{es}' check (cardinality(languages) <= 10),
  updated_at timestamptz not null default now()
);

-- Content snapshot columns are repeated in favorites / collection items so lists render without
-- calling providers again. Only metadata needed for display and taste profiling is stored.

-- favorite_items (status: favorite | watchlist) --------------------------------
create table if not exists public.favorite_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_ref text not null check (item_ref ~ '^(deezer|tmdb|tvmaze|wikidata|gbooks|openlibrary):(track|album|artist|movie|tv|book):[A-Za-z0-9_\-]{1,64}$'),
  provider public.content_provider not null,
  kind public.content_kind not null,
  category public.content_category not null,
  list text not null default 'favorite' check (list in ('favorite', 'watchlist')),
  title text not null check (char_length(title) <= 400),
  subtitle text check (char_length(subtitle) <= 400),
  image_url text check (image_url is null or image_url ~ '^https://'),
  year int check (year is null or year between 1000 and 3000),
  genres text[] not null default '{}',
  creators text[] not null default '{}',
  keywords text[] not null default '{}',
  language text,
  created_at timestamptz not null default now(),
  unique (user_id, item_ref, list)
);
create index if not exists favorite_items_user_idx on public.favorite_items (user_id, category, created_at desc);

-- collections ------------------------------------------------------------------
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text check (char_length(description) <= 400),
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists collections_user_idx on public.collections (user_id, position);

create table if not exists public.collection_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  item_ref text not null check (item_ref ~ '^(deezer|tmdb|tvmaze|wikidata|gbooks|openlibrary):(track|album|artist|movie|tv|book):[A-Za-z0-9_\-]{1,64}$'),
  provider public.content_provider not null,
  kind public.content_kind not null,
  category public.content_category not null,
  title text not null check (char_length(title) <= 400),
  subtitle text check (char_length(subtitle) <= 400),
  image_url text check (image_url is null or image_url ~ '^https://'),
  year int,
  genres text[] not null default '{}',
  creators text[] not null default '{}',
  note text check (char_length(note) <= 280),
  position int not null default 0,
  created_at timestamptz not null default now(),
  unique (collection_id, item_ref)
);
create index if not exists collection_items_collection_idx on public.collection_items (collection_id, position);

-- ratings ----------------------------------------------------------------------
create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_ref text not null check (item_ref ~ '^(deezer|tmdb|tvmaze|wikidata|gbooks|openlibrary):(track|album|artist|movie|tv|book):[A-Za-z0-9_\-]{1,64}$'),
  provider public.content_provider not null,
  kind public.content_kind not null,
  category public.content_category not null,
  value public.rating_value not null,
  title text not null check (char_length(title) <= 400),
  subtitle text,
  image_url text check (image_url is null or image_url ~ '^https://'),
  year int,
  genres text[] not null default '{}',
  creators text[] not null default '{}',
  keywords text[] not null default '{}',
  language text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, item_ref)
);
create index if not exists ratings_user_idx on public.ratings (user_id, updated_at desc);

-- search_history -------------------------------------------------------------
create table if not exists public.search_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  query text not null check (char_length(query) between 1 and 200),
  category text check (category in ('all', 'music', 'movies', 'series', 'books')),
  created_at timestamptz not null default now()
);
create index if not exists search_history_user_idx on public.search_history (user_id, created_at desc);

-- recommendation_history: what MOOD showed/opened and why ---------------------
create table if not exists public.recommendation_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  item_ref text not null,
  category public.content_category not null,
  title text not null check (char_length(title) <= 400),
  image_url text check (image_url is null or image_url ~ '^https://'),
  source text not null check (source in ('similar', 'cross', 'mood', 'surprise', 'for-you', 'match', 'search')),
  tier text check (tier in ('very-close', 'similar', 'related', 'unexpected')),
  score numeric(4, 3),
  explanation text check (char_length(explanation) <= 600),
  created_at timestamptz not null default now()
);
create index if not exists recommendation_history_user_idx on public.recommendation_history (user_id, created_at desc);

-- mood_preferences -----------------------------------------------------------
create table if not exists public.mood_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mood public.mood_id not null,
  is_favorite boolean not null default false,
  times_selected int not null default 0 check (times_selected >= 0),
  last_selected_at timestamptz,
  unique (user_id, mood)
);

-- user_discovery_settings ----------------------------------------------------
create table if not exists public.user_discovery_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  content_languages text[] not null default '{es}',
  region text not null default 'ES' check (region ~ '^[A-Z]{2}$'),
  serendipity numeric(3, 2) not null default 0.15 check (serendipity between 0 and 0.5),
  hide_disliked boolean not null default true,
  save_search_history boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Triggers -------------------------------------------------------------------
drop trigger if exists profiles_updated on public.profiles;
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists prefs_updated on public.user_preferences;
create trigger prefs_updated before update on public.user_preferences for each row execute function public.set_updated_at();
drop trigger if exists collections_updated on public.collections;
create trigger collections_updated before update on public.collections for each row execute function public.set_updated_at();
drop trigger if exists ratings_updated on public.ratings;
create trigger ratings_updated before update on public.ratings for each row execute function public.set_updated_at();
drop trigger if exists discovery_updated on public.user_discovery_settings;
create trigger discovery_updated before update on public.user_discovery_settings for each row execute function public.set_updated_at();

-- A collection item must belong to a collection owned by the same user.
create or replace function public.check_collection_owner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.collections c where c.id = new.collection_id and c.user_id = new.user_id) then
    raise exception 'collection does not belong to user';
  end if;
  return new;
end $$;
drop trigger if exists collection_items_owner on public.collection_items;
create trigger collection_items_owner before insert or update on public.collection_items for each row execute function public.check_collection_owner();

-- Create profile + settings rows automatically on sign-up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)), 60))
  on conflict (id) do nothing;
  insert into public.user_preferences (user_id) values (new.id) on conflict do nothing;
  insert into public.user_discovery_settings (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Row Level Security -----------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.favorite_items enable row level security;
alter table public.collections enable row level security;
alter table public.collection_items enable row level security;
alter table public.ratings enable row level security;
alter table public.search_history enable row level security;
alter table public.recommendation_history enable row level security;
alter table public.mood_preferences enable row level security;
alter table public.user_discovery_settings enable row level security;

-- profiles: id is the owner column
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Tables owned through user_id: full CRUD on own rows only.
do $$
declare t text;
begin
  foreach t in array array['user_preferences', 'favorite_items', 'collections', 'collection_items', 'ratings',
                           'search_history', 'recommendation_history', 'mood_preferences', 'user_discovery_settings']
  loop
    execute format('drop policy if exists "%1$s_select_own" on public.%1$I', t);
    execute format('create policy "%1$s_select_own" on public.%1$I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('drop policy if exists "%1$s_insert_own" on public.%1$I', t);
    execute format('create policy "%1$s_insert_own" on public.%1$I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('drop policy if exists "%1$s_update_own" on public.%1$I', t);
    execute format('create policy "%1$s_update_own" on public.%1$I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('drop policy if exists "%1$s_delete_own" on public.%1$I', t);
    execute format('create policy "%1$s_delete_own" on public.%1$I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- Anonymous users get nothing.
revoke all on all tables in schema public from anon;

-- ===== supabase/migrations/20261210000000_accounts.sql =====
-- MOOD — accounts, profiles, mood history and avatars.
-- Run after 20261209000000_init.sql. Idempotent: safe to run more than once.

-- 1. "Completed" list (alongside favorite / watchlist) -------------------------------
alter table public.favorite_items drop constraint if exists favorite_items_list_check;
alter table public.favorite_items add constraint favorite_items_list_check check (list in ('favorite', 'watchlist', 'completed'));

-- 2. Usernames -------------------------------------------------------------------------
alter table public.profiles add column if not exists username text;
alter table public.profiles drop constraint if exists profiles_username_format;
alter table public.profiles add constraint profiles_username_format check (username is null or username ~ '^[a-z0-9_.]{3,24}$');
create unique index if not exists profiles_username_key on public.profiles (lower(username)) where username is not null;

-- Availability check without exposing other people's profiles (RLS keeps profiles private).
create or replace function public.username_available(candidate text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (
    select 1 from public.profiles
    where lower(username) = lower(candidate) and id <> (select auth.uid())
  );
$$;
revoke all on function public.username_available(text) from public, anon;
grant execute on function public.username_available(text) to authenticated;

-- 3. Mood history (append-only log of every mood the user picks) -------------------
create table if not exists public.mood_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mood public.mood_id not null,
  created_at timestamptz not null default now()
);
create index if not exists mood_history_user_created_idx on public.mood_history (user_id, created_at desc);
alter table public.mood_history enable row level security;
drop policy if exists "mood_history_select_own" on public.mood_history;
create policy "mood_history_select_own" on public.mood_history for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "mood_history_insert_own" on public.mood_history;
create policy "mood_history_insert_own" on public.mood_history for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "mood_history_delete_own" on public.mood_history;
create policy "mood_history_delete_own" on public.mood_history for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.mood_history from anon;

-- 4. Sign-up: take the name / avatar from email sign-up or from Google metadata -----
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  pic text := coalesce(meta ->> 'avatar_url', meta ->> 'picture');
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(meta ->> 'display_name', meta ->> 'full_name', meta ->> 'name', split_part(new.email, '@', 1)), 60),
    case when pic ~ '^https://' then pic end
  )
  on conflict (id) do nothing;
  insert into public.user_preferences (user_id) values (new.id) on conflict do nothing;
  insert into public.user_discovery_settings (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

-- 5. Delete my account: removes the auth user; every table cascades on user_id.
--    (Avatar files are removed by the app through the Storage API first: Supabase blocks
--    direct SQL deletes on storage.objects.)
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = me;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 6. Avatars bucket: public read, each user writes only inside "<their uid>/" ---------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars_select_own" on storage.objects;
create policy "avatars_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ===== supabase/migrations/20261211000000_preferences.sql =====
-- MOOD — appearance, language, visual preferences, new moods and saved images.
-- Run after 20261210000000_accounts.sql. Additive and idempotent: no data is removed or rewritten.

-- 1. New moods (existing ids are kept; "relaxed" is displayed as Calm). ADD VALUE never touches rows.
alter type public.mood_id add value if not exists 'anxious';
alter type public.mood_id add value if not exists 'lonely';
alter type public.mood_id add value if not exists 'creative';
alter type public.mood_id add value if not exists 'energetic';
alter type public.mood_id add value if not exists 'hopeful';

-- 2. Theme + language follow the account across devices (null = use the device setting).
alter table public.profiles add column if not exists theme text;
alter table public.profiles add column if not exists locale text;
alter table public.profiles drop constraint if exists profiles_theme_check;
alter table public.profiles add constraint profiles_theme_check check (theme is null or theme in ('light', 'dark', 'system'));
alter table public.profiles drop constraint if exists profiles_locale_check;
alter table public.profiles add constraint profiles_locale_check check (locale is null or locale in ('es', 'en', 'zh', 'ja', 'ru'));

-- 3. Visual preferences (favourite colours, photography aesthetics, inspiration categories) and privacy.
alter table public.user_preferences add column if not exists visual jsonb not null default '{}'::jsonb;
alter table public.user_preferences add column if not exists moods text[] not null default '{}';
alter table public.user_discovery_settings add column if not exists personalize boolean not null default true;

-- 4. Saved visual inspiration (Pexels / Openverse photos), optionally filed in a collection.
create table if not exists public.saved_images (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('pexels', 'openverse')),
  external_id text not null check (char_length(external_id) between 1 and 80),
  image_url text not null check (image_url ~ '^https://'),
  thumb_url text check (thumb_url is null or thumb_url ~ '^https://'),
  page_url text check (page_url is null or page_url ~ '^https://'),
  alt text check (char_length(alt) <= 400),
  photographer text check (char_length(photographer) <= 200),
  photographer_url text check (photographer_url is null or photographer_url ~ '^https://'),
  license text check (char_length(license) <= 80),
  aesthetic text check (char_length(aesthetic) <= 80),
  avg_color text check (avg_color is null or avg_color ~ '^#[0-9A-Fa-f]{6}$'),
  width int,
  height int,
  collection_id uuid references public.collections (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, provider, external_id)
);
create index if not exists saved_images_user_created_idx on public.saved_images (user_id, created_at desc);
alter table public.saved_images enable row level security;
drop policy if exists "saved_images_select_own" on public.saved_images;
create policy "saved_images_select_own" on public.saved_images for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "saved_images_insert_own" on public.saved_images;
create policy "saved_images_insert_own" on public.saved_images for insert to authenticated with check (
  (select auth.uid()) = user_id
  and (collection_id is null or exists (select 1 from public.collections c where c.id = collection_id and c.user_id = (select auth.uid())))
);
drop policy if exists "saved_images_update_own" on public.saved_images;
create policy "saved_images_update_own" on public.saved_images for update to authenticated using ((select auth.uid()) = user_id) with check (
  (select auth.uid()) = user_id
  and (collection_id is null or exists (select 1 from public.collections c where c.id = collection_id and c.user_id = (select auth.uid())))
);
drop policy if exists "saved_images_delete_own" on public.saved_images;
create policy "saved_images_delete_own" on public.saved_images for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.saved_images from anon;

-- ===== supabase/migrations/20261212000000_api_grants.sql =====
-- MOOD — Data API privileges for signed-in users.
-- Newer Supabase projects no longer grant table privileges to the API roles by default,
-- so without this every request from a signed-in user fails with 403 (42501).
-- Row Level Security still decides WHICH rows each user can touch (only their own);
-- these grants only allow the `authenticated` role to reach the tables at all.
-- Additive and safe to re-run. `anon` (visitors without a session) gets nothing.

do $$
declare missing text;
begin
  select string_agg(c.relname, ', ') into missing
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
  if missing is not null then
    raise exception 'Refusing to grant: RLS is disabled on %', missing;
  end if;
end $$;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
