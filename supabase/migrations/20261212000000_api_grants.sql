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
