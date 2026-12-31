// An event's dates and what follows from them: where it is listed, and when it is removed. The
// server and the browser both read this file (ADR 6). A day is a "YYYY-MM-DD" string, so days
// compare as text and no time zone can move one.

// A finished event stays this many days after its last one, then goes to Deleted events.
export const DAYS_AFTER_EVENT = 7;

export interface EventDates {
  // The day the event starts, or "" for an event without a date, which is never removed.
  date: string;
  // The same as `date` for a one-day event. "" without a date, and in events saved before every
  // dated event kept one.
  lastDay: string;
}

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function addDays(day: string, days: number): string {
  const at = new Date(`${day}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() + days);
  return at.toISOString().slice(0, 10);
}

// 31 February rolls over to March, so it does not read back as itself.
const isDay = (value: string) =>
  DAY_PATTERN.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
  addDays(value, 0) === value;

const endOf = (event: EventDates) => event.lastDay || event.date;

// The day the event goes to Deleted events, or "" for one without a date.
export function removalDay(event: EventDates): string {
  return event.date ? addDays(endOf(event), DAYS_AFTER_EVENT) : "";
}

export function isFinished(event: EventDates, today: string): boolean {
  return Boolean(event.date) && endOf(event) < today;
}

export function isDueForRemoval(event: EventDates, today: string): boolean {
  return Boolean(event.date) && today >= removalDay(event);
}

// An event with a date is always saved with a last day.
export function cleanDates(date: string, lastDay: string): EventDates {
  return { date, lastDay: lastDay || date };
}

// Why these dates cannot be saved, or "". Dates that would remove the event at once are
// refused: that is most often a wrong year.
export function datesProblem(dates: EventDates, today: string): string {
  const { date, lastDay } = dates;
  if ((date && !isDay(date)) || (lastDay && !isDay(lastDay)))
    return "That is not a date. Choose it from the calendar.";
  if (lastDay && !date) return "Add the date the event starts too.";
  if (lastDay && lastDay < date)
    return "The last day cannot be before the date the event starts.";
  if (isDueForRemoval(dates, today))
    return "That was more than a week ago, so the event would be removed at once. Check the year, or leave the date empty.";
  return "";
}

// The order of the All events page: events on now or coming, soonest first; then those without
// a date; then finished ones, the latest first. Events that tie keep the order they came in.
export function sortByDate<T extends EventDates>(
  events: T[],
  today: string,
): T[] {
  const group = (e: T) => (isFinished(e, today) ? 2 : e.date ? 0 : 1);
  return events.toSorted((a, b) => {
    const by = group(a) - group(b);
    if (by) return by;
    if (group(a) === 0) return a.date.localeCompare(b.date);
    // Those without a date have no last day, so they compare as equal.
    return endOf(b).localeCompare(endOf(a));
  });
}
