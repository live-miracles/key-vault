// The "All events" page: whether the address opens an event or the list, and the card each event
// gets in the list. Pure: it takes the loaded data and bunryu's report as parameters.

import {
  isFinished,
  removalDay,
  sortByDate,
} from "../../supabase/functions/_shared/schedule.ts";
import type { EventDates } from "../../supabase/functions/_shared/schedule.ts";
import { countLabels, statusCountsHtml } from "./cards.ts";
import type { CardContext } from "./cards.ts";
import { formatDate, localDay } from "./format.ts";
import { escapeHtml } from "./html.ts";
import type { EventItem, LoadedData } from "./model.ts";
import type { KeyNote } from "./status-wording.ts";

// Whether there is a list to go back to: with one event, and no way to add another, there is
// nothing to choose.
export function hasEventList(
  data: Pick<LoadedData, "events" | "canCreateEvents">,
): boolean {
  return data.canCreateEvents || data.events.length > 1;
}

// The event to open for what the address asks: its id, or "" for the list.
export function resolveEvent(
  data: Pick<LoadedData, "events" | "canCreateEvents">,
  wanted: string | null,
): string {
  if (wanted && data.events.some((e) => e.id === wanted)) return wanted;
  return hasEventList(data) ? "" : (data.events[0]?.id ?? "");
}

// What an event says about its dates: when it is, and once it is over, when it goes. Both ""
// for an event without a date.
export function describeDates(
  event: EventDates,
  nowMs: number,
): { when: string; over: string } {
  if (!event.date) return { when: "", over: "" };
  const day = (value: string) => formatDate(value, nowMs);
  const several = event.lastDay && event.lastDay !== event.date;
  const when = several
    ? `${day(event.date)} – ${day(event.lastDay)}`
    : day(event.date);
  const over = isFinished(event, localDay(nowMs))
    ? `Over. Will be removed on ${day(removalDay(event))}.`
    : "";
  return { when, over };
}

// The All events page in its two groups, each in order: the finished ones have their own,
// under the others.
export function groupEvents<T extends EventDates>(
  events: T[],
  nowMs: number,
): { current: T[]; over: T[] } {
  const today = localDay(nowMs);
  const sorted = sortByDate(events, today);
  return {
    current: sorted.filter((e) => !isFinished(e, today)),
    over: sorted.filter((e) => isFinished(e, today)),
  };
}

export function eventTileHtml(event: EventItem, ctx: CardContext): string {
  const keys = ctx.data.keys.filter((k) => k.event === event.id);
  const counts = countLabels(keys, ctx);
  const has = (state: KeyNote["state"]) =>
    counts.some((c) => c.state === state);
  const tint = has("error")
    ? "tint-error"
    : has("warning")
      ? "tint-warning"
      : "";
  const total = keys.length
    ? `${keys.length} destination${keys.length === 1 ? "" : "s"}`
    : "No destinations yet";
  const { when, over } = describeDates(event, ctx.nowMs);
  const dates = [
    when && `<span class="event-tile-date">${escapeHtml(when)}</span>`,
    over && `<span class="event-tile-over">${escapeHtml(over)}</span>`,
  ]
    .filter(Boolean)
    .join("");
  return `
        <button type="button" class="event-tile ${tint}" data-action="open-event" data-event-id="${escapeHtml(event.id)}">
            <span class="event-tile-name">${escapeHtml(event.name)}</span>
            ${dates}
            <span class="event-tile-total">${total}</span>
            <span class="event-tile-counts">${statusCountsHtml(counts)}</span>
        </button>`;
}
