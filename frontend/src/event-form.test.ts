import assert from "node:assert/strict";
import test from "node:test";

import { lastDayAfterStart } from "./event-form.ts";

test("the last day fills in with the first, and follows it", () => {
  assert.equal(lastDayAfterStart("", "", "2027-03-10"), "2027-03-10");
  assert.equal(
    lastDayAfterStart("2027-03-10", "2027-03-10", "2027-03-05"),
    "2027-03-05",
  );
});

test("a later last day that was chosen is kept", () => {
  assert.equal(
    lastDayAfterStart("2027-03-12", "2027-03-10", "2027-03-11"),
    "2027-03-12",
  );
});

test("a last day left before the first day moves to it", () => {
  assert.equal(
    lastDayAfterStart("2027-03-12", "2027-03-10", "2027-04-01"),
    "2027-04-01",
  );
});

test("clearing the first day clears only a last day that was following it", () => {
  assert.equal(lastDayAfterStart("2027-03-10", "2027-03-10", ""), "");
  assert.equal(lastDayAfterStart("2027-03-12", "2027-03-10", ""), "2027-03-12");
});
