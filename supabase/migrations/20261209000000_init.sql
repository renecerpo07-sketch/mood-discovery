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
  create type public.mood_id as enum ('nostalgic', 'melancholic', 'romantic', 'joyful', 'calm', 'inspiring', 'mysterious', 'reflective', 'adventurous', 'motivated');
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
