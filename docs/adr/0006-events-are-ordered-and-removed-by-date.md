# 6. Events are ordered and removed by their dates

Status: accepted (2026-12-27)

## Context

Admins put the events in order by dragging cards, and deleted old ones by hand. An event can have dates instead, which say both where it belongs in the list and when it is over.

## Decision

- **A date is optional.** A dated event has a first and a last day, the same for one day: the form fills the last day in from the first, so it is picked from the right month, and the server never saves one without the other. One without a date is listed after the dated ones that are not over, and is never removed, for streams that do not end. The order set by hand is gone.
- **A week after its last day an event goes to Deleted events**, the same trash as a deleted one: kept 30 days, then removed for good with its stream keys. History records it as done by "Key Vault". The week leaves time to fix a wrong date or reuse the links.
- **Removed when somebody loads the data**, as the trash is emptied, with no scheduled job to set up. Nothing shows an event while nobody looks, so doing it late does no harm: the 30 days start when it is removed.
- **The server's day is the UTC day.** The browser says "Over" by the person's own day. They differ by hours, which a week's margin makes no matter.
- **Dates that are already a week past are refused**, because a wrong year would remove the event at the next load.
- **Bringing back a long finished event clears its dates**, or it would be removed again at once.
- **Dates are not part of a version.** Restoring an old version of an event leaves them as they are, so it cannot bring back a date that removes the event.

The rules are in `supabase/functions/_shared/schedule.ts`.
