-- An event can have a date, and a last day when it runs several days. The All events page is
-- ordered by them, and the API moves an event to Deleted events a week after it has ended
-- (supabase/functions/_shared/schedule.ts). Both are null for an event without a date, which is
-- never removed. They replace the order admins set by hand.

alter table public.events
  add column event_date date,
  add column last_day date,
  add constraint events_last_day_check
    check (last_day is null or (event_date is not null and last_day >= event_date));

drop function public.reorder_events(uuid[]);
alter table public.events drop column sort_order;
