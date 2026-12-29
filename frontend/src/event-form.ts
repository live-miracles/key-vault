// The rules of the event form, apart from the page.

// What the last day becomes when the first day changes from `before` to `date`. It follows the
// first day, so a one-day event needs one pick, and a longer one starts from the right month. A
// later last day that was chosen is kept.
export function lastDayAfterStart(
  lastDay: string,
  before: string,
  date: string,
): string {
  if (!date) return lastDay === before ? "" : lastDay;
  if (lastDay === before || lastDay < date) return date;
  return lastDay;
}
