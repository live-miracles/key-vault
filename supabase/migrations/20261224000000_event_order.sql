-- Admins can put the events in an order of their own on the All events page. `sort_order` is
-- null for an event nobody has placed: those follow the placed ones, oldest first, so existing
-- events keep the order they had and a new one goes to the end.

alter table public.events add column sort_order integer;

-- The ids of the events, first to last.
create function public.reorder_events(p_ids uuid[])
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.events e
  set sort_order = o.position
  from unnest(p_ids) with ordinality as o(id, position)
  where e.id = o.id;
$$;

revoke execute on function public.reorder_events(uuid[]) from public;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.reorder_events(uuid[]) to service_role;
  end if;
end;
$$;
