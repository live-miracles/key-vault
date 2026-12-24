import assert from "node:assert/strict";
import test from "node:test";

import { eventTileHtml, hasEventList, resolveEvent } from "./event-list.ts";
import { emptyData } from "./model.ts";
import type { EventItem, KeyItem, LoadedData } from "./model.ts";
import type {
  KeyStatus,
  StatusReport,
} from "../../supabase/functions/_shared/status.ts";

function event(id: string, name = id): EventItem {
  return { id, name } as EventItem;
}

function data(events: EventItem[], canCreateEvents = false): LoadedData {
  return { ...emptyData(), events, canCreateEvents };
}

function destinations(eventId: string, ids: string[]): KeyItem[] {
  return ids.map((id) => ({ id, event: eventId, input: "hindi" }) as KeyItem);
}

function report(states: Record<string, KeyStatus["state"]>): StatusReport {
  const keys = Object.fromEntries(
    Object.entries(states).map(([id, state]) => [id, { state }]),
  );
  return { online: true, keys, inputs: {} } as unknown as StatusReport;
}

test("an address naming an event opens that event", () => {
  const two = data([event("winter"), event("spring")]);

  assert.equal(resolveEvent(two, "spring"), "spring");
});

test("an address naming no event opens the list of events", () => {
  const two = data([event("winter"), event("spring")]);

  assert.equal(resolveEvent(two, null), "");
});

test("an address naming an event that is gone opens the list of events", () => {
  const two = data([event("winter"), event("spring")]);

  assert.equal(resolveEvent(two, "autumn"), "");
});

test("someone with one event and no way to add more goes straight into it", () => {
  const one = data([event("winter")]);

  assert.equal(resolveEvent(one, null), "winter");
  assert.equal(hasEventList(one), false);
});

test("someone who can add events gets the list even with one event", () => {
  const one = data([event("winter")], true);

  assert.equal(resolveEvent(one, null), "");
  assert.equal(hasEventList(one), true);
});

test("an event's card counts its own destinations and their states", () => {
  const loaded = data([event("winter", "Winter Retreat"), event("spring")]);
  loaded.keys = [
    ...destinations("winter", ["a", "b", "c", "d"]),
    ...destinations("spring", ["e"]),
  ];
  const html = eventTileHtml(loaded.events[0], {
    data: loaded,
    report: report({
      a: "running",
      b: "running",
      c: "warning",
      d: "error",
      e: "error",
    }),
    nowMs: 0,
  });

  assert.match(html, /Winter Retreat/);
  assert.match(html, /4 destinations/);
  assert.match(html, />1 Problem</);
  assert.match(html, />1 Unstable</);
  assert.match(html, />2 Live</);
  assert.match(html, /tint-error/);
});

test("an event's card counts destinations the streaming team has not set up", () => {
  const loaded = data([event("winter")]);
  loaded.keys = destinations("winter", ["a", "b"]);
  const html = eventTileHtml(loaded.events[0], {
    data: loaded,
    report: report({ a: "running", b: "not_configured" }),
    nowMs: 0,
  });

  assert.match(html, />1 Live</);
  assert.match(html, />1 Not set up yet</);
});

test("an event's card with nothing wrong is not tinted", () => {
  const loaded = data([event("winter")]);
  loaded.keys = destinations("winter", ["a"]);
  const html = eventTileHtml(loaded.events[0], {
    data: loaded,
    report: report({ a: "running" }),
    nowMs: 0,
  });

  assert.match(html, /1 destination</);
  assert.doesNotMatch(html, /tint-/);
});

test("an event without destinations says so", () => {
  const loaded = data([event("winter")]);
  const html = eventTileHtml(loaded.events[0], {
    data: loaded,
    report: null,
    nowMs: 0,
  });

  assert.match(html, /No destinations yet/);
});

test("an event's name is shown as text, never as markup", () => {
  const loaded = data([event("x", "<img>")]);
  const html = eventTileHtml(loaded.events[0], {
    data: loaded,
    report: null,
    nowMs: 0,
  });

  assert.doesNotMatch(html, /<img>/);
});

test("an event's card can be dragged only by someone who may reorder", () => {
  const loaded = data([event("winter")]);
  const tile = () =>
    eventTileHtml(loaded.events[0], { data: loaded, report: null, nowMs: 0 });

  assert.doesNotMatch(tile(), /draggable/);
  loaded.canReorderEvents = true;
  assert.match(tile(), /draggable="true"/);
});
