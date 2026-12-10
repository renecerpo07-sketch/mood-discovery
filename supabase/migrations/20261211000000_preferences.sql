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
