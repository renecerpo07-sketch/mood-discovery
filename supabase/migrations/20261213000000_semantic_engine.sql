-- MOOD semantic recommendation engine.
-- Safe and additive: creates new tables, a function and the pgvector extension. Changes no existing data.
--
-- Data is kept in clearly separated layers:
--   1. verified data         work_semantics.verified        (as received from Deezer, Wikidata, TVmaze, Open Library…)
--   2. semantic analysis     work_semantics.vector/evidence  (derived from 1, every dimension traceable to its labels)
--   3. similarity inferences semantic_relations              (derived from 2, per analyzer version)
--   4. learned preferences   recommendation_feedback         (per user, private)

create extension if not exists vector with schema extensions;

-- 4. Per-user feedback on recommendations ---------------------------------------------------
create table if not exists public.recommendation_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  item_ref text not null check (item_ref ~ '^(deezer|tmdb|tvmaze|wikidata|gbooks|openlibrary):(track|album|artist|movie|tv|book):[A-Za-z0-9_\-]{1,64}$'),
  seed_ref text check (seed_ref is null or char_length(seed_ref) <= 120),
  category text not null check (category in ('music', 'movies', 'series', 'books')),
  title text not null check (char_length(title) <= 400),
  creators text[] not null default '{}' check (cardinality(creators) <= 12),
  action text not null check (action in ('interested', 'not_for_me', 'known', 'more_like', 'different', 'explain', 'saved', 'aspects')),
  aspects_liked text[] not null default '{}' check (aspects_liked <@ array['atmosphere','feeling','story','aesthetic','sound','characters','depth','creativity']::text[]),
  aspects_disliked text[] not null default '{}' check (aspects_disliked <@ array['atmosphere','feeling','story','aesthetic','sound','characters','depth','creativity']::text[]),
  -- semantic vector of the work at the time of the feedback (top dimensions, 0..1)
  vector jsonb not null default '{}'::jsonb check (jsonb_typeof(vector) = 'object' and pg_column_size(vector) < 4000),
  score numeric(4, 3),
  created_at timestamptz not null default now()
);
create index if not exists recommendation_feedback_user_idx on public.recommendation_feedback (user_id, created_at desc);
create index if not exists recommendation_feedback_item_idx on public.recommendation_feedback (user_id, item_ref);

alter table public.recommendation_feedback enable row level security;
drop policy if exists "feedback: own rows" on public.recommendation_feedback;
create policy "feedback: own rows" on public.recommendation_feedback
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.recommendation_feedback to authenticated;

-- 1 + 2. Shared semantic catalog -------------------------------------------------------------
-- Readable by everyone (it only describes public works); written only by the server with the secret key.
create table if not exists public.work_semantics (
  ref text primary key check (ref ~ '^(deezer|tmdb|tvmaze|wikidata|gbooks|openlibrary):(track|album|artist|movie|tv|book):[A-Za-z0-9_\-]{1,64}$'),
  category text not null check (category in ('music', 'movies', 'series', 'books')),
  kind text not null,
  title text not null,
  creators text[] not null default '{}',
  year int,
  image_url text,
  verified jsonb not null default '{}'::jsonb,
  vector jsonb not null default '{}'::jsonb,
  evidence jsonb not null default '{}'::jsonb,
  experiences jsonb not null default '{}'::jsonb,
  embedding extensions.vector(112),
  confidence numeric(3, 2) not null default 0,
  analyzer text not null,
  updated_at timestamptz not null default now()
);
create index if not exists work_semantics_category_idx on public.work_semantics (category);
create index if not exists work_semantics_embedding_idx on public.work_semantics using hnsw (embedding extensions.vector_cosine_ops);

alter table public.work_semantics enable row level security;
drop policy if exists "work_semantics: public read" on public.work_semantics;
create policy "work_semantics: public read" on public.work_semantics for select to anon, authenticated using (true);
grant select on public.work_semantics to anon, authenticated;
-- No insert/update/delete policies: only the service role (server) writes.
revoke insert, update, delete on public.work_semantics from anon, authenticated;

-- 3. Similarity inferences -------------------------------------------------------------------
create table if not exists public.semantic_relations (
  seed_ref text not null,
  cand_ref text not null,
  analyzer text not null,
  score numeric(4, 3) not null,
  confidence numeric(3, 2) not null,
  facets jsonb not null default '{}'::jsonb,
  shared text[] not null default '{}',
  cross_category boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (seed_ref, cand_ref, analyzer)
);
create index if not exists semantic_relations_seed_idx on public.semantic_relations (seed_ref, score desc);

alter table public.semantic_relations enable row level security;
drop policy if exists "semantic_relations: public read" on public.semantic_relations;
create policy "semantic_relations: public read" on public.semantic_relations for select to anon, authenticated using (true);
grant select on public.semantic_relations to anon, authenticated;
revoke insert, update, delete on public.semantic_relations from anon, authenticated;

-- Vector search over the shared catalog (cosine similarity, 1 = identical) --------------------
create or replace function public.match_semantic_works(query extensions.vector(112), only_category text default null, match_count int default 30, exclude_refs text[] default '{}')
returns table (ref text, category text, kind text, title text, creators text[], year int, image_url text, vector jsonb, confidence numeric, similarity float)
language sql stable
set search_path = public, extensions
as $$
  select w.ref, w.category, w.kind, w.title, w.creators, w.year, w.image_url, w.vector, w.confidence,
         1 - (w.embedding <=> query) as similarity
  from public.work_semantics w
  where w.embedding is not null
    and (only_category is null or w.category = only_category)
    and not (w.ref = any (exclude_refs))
  order by w.embedding <=> query
  limit least(greatest(match_count, 1), 100);
$$;
grant execute on function public.match_semantic_works(extensions.vector, text, int, text[]) to anon, authenticated;
