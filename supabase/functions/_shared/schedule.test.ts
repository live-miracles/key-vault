import assert from "node:assert/strict";
import test from "node:test";

import {
  cleanDates,
  datesProblem,
  isDueForRemoval,
  isFinished,
  removalDay,
  sortByDate,
} from "./schedule.ts";

const on = (date: string, lastDay = "") => ({ date, lastDay });

test("an event is removed seven days after its last day", () => {
  assert.equal(removalDay(on("2026-12-27")), "2027-01-03");
  assert.equal(removalDay(on("2026-12-20", "2026-12-27")), "2027-01-03");
  assert.equal(isDueForRemoval(on("2026-12-27"), "2027-01-02"), false);
  assert.equal(isDueForRemoval(on("2026-12-27"), "2027-01-03"), true);
});

test("an event without a date is never finished or removed", () => {
  assert.equal(removalDay(on("")), "");
  assert.equal(isFinished(on(""), "2030-01-01"), false);
  assert.equal(isDueForRemoval(on(""), "2030-01-01"), false);
});

test("an event is finished the day after its last day", () => {
  assert.equal(isFinished(on("2026-12-25", "2026-12-27"), "2026-12-27"), false);
  assert.equal(isFinished(on("2026-12-25", "2026-12-27"), "2026-12-28"), true);
});

test("events on now or coming are first, then those without a date, then finished ones", () => {
  const events = [
    { name: "none", ...on("") },
    { name: "next month", ...on("2027-01-20") },
    { name: "over long ago", ...on("2026-12-22") },
    { name: "over yesterday", ...on("2026-12-26") },
    { name: "on now", ...on("2026-12-26", "2026-12-28") },
    { name: "tomorrow", ...on("2026-12-28") },
  ];

  assert.deepEqual(
    sortByDate(events, "2026-12-27").map((e) => e.name),
    [
      "on now",
      "tomorrow",
      "next month",
      "none",
      "over yesterday",
      "over long ago",
    ],
  );
});

test("dates that cannot be saved say why", () => {
  const problem = (date: string, lastDay = "") =>
    datesProblem(on(date, lastDay), "2026-12-27");

  assert.equal(problem(""), "");
  assert.equal(problem("2026-12-21"), "");
  assert.equal(problem("2026-12-27", "2026-12-30"), "");
  assert.match(problem("27/12/2026"), /not a date/);
  assert.match(problem("2027-02-31"), /not a date/);
  assert.match(problem("2027-13-01"), /not a date/);
  assert.match(problem("", "2026-12-30"), /starts too/);
  assert.match(problem("2026-12-30", "2026-12-28"), /before/);
  assert.match(problem("2026-12-20"), /removed at once/);
  assert.match(problem("2025-12-28"), /removed at once/);
});

test("an event with a date always has a last day", () => {
  assert.deepEqual(
    cleanDates("2026-12-27", ""),
    on("2026-12-27", "2026-12-27"),
  );
  assert.deepEqual(
    cleanDates("2026-12-27", "2026-12-29"),
    on("2026-12-27", "2026-12-29"),
  );
  assert.deepEqual(cleanDates("", ""), on(""));
});
