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
