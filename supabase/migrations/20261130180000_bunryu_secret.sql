-- The secret bunryu is set up with moves from the KEY_VAULT_SECRET function secret into the
-- database, so the app needs one setting fewer and an owner can replace it from the bunryu dialog.
-- The ingest token and the hash secret are still derived from it in the Edge Functions
-- (_shared/secrets.ts); only where it is kept changes.
--
-- One row at most. It is made the first time the api function needs it, from 32 random bytes
-- the function generates, and is only ever reached with the service role: row level security is
-- on with no policy, and `anon` and `authenticated` get nothing.

create table public.bunryu_secret (
  id boolean primary key default true check (id),
  secret text not null check (secret ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
alter table public.bunryu_secret enable row level security;

-- Returns the secret, keeping `p_candidate` as it the first time. Two callers at once both get
-- the one that was stored.
create function public.bunryu_secret(p_candidate text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  stored text;
begin
  insert into public.bunryu_secret (id, secret) values (true, p_candidate)
  on conflict (id) do nothing;
  select secret into stored from public.bunryu_secret where id;
  return stored;
end;
$$;

-- Replaces the secret and forgets every bunryu server with its statuses, in one transaction.
-- Anything reported under the old secret was reported by whoever held it, which after a
-- replacement may be someone who should not have; the genuine servers come back with their
-- next report under the new one.
create function public.replace_bunryu_secret(p_secret text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.bunryu_secret (id, secret) values (true, p_secret)
  on conflict (id) do update set secret = excluded.secret, created_at = now();
  -- Statuses go with their server (on delete cascade). `where true`: Supabase refuses a delete
  -- with no where clause.
  delete from public.ingest_instances where true;
end;
$$;

revoke all on public.bunryu_secret from public;
revoke execute on function public.bunryu_secret(text) from public;
revoke execute on function public.replace_bunryu_secret(text) from public;

do $$
declare
  api_role text;
begin
  foreach api_role in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = api_role) then
      execute format('revoke all on public.bunryu_secret from %I', api_role);
      execute format('revoke execute on function public.bunryu_secret(text) from %I', api_role);
      execute format('revoke execute on function public.replace_bunryu_secret(text) from %I', api_role);
    end if;
  end loop;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select on public.bunryu_secret to service_role;
    grant execute on function public.bunryu_secret(text) to service_role;
    grant execute on function public.replace_bunryu_secret(text) to service_role;
  end if;
end;
$$;
