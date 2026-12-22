import assert from "node:assert/strict";
import test from "node:test";
import { eventMenuItems } from "./event-menu.ts";

const owner = { can: { rename: true, delete: true } };
const editor = { can: { rename: false, delete: false } };

test("an admin's event menu lists History, Rename and Delete, Delete last and marked as risky", () => {
  const items = eventMenuItems(owner, true);
  assert.deepEqual(
    items.map((item) => item.action),
    ["open-compare", "edit-event", "delete-event"],
  );
  assert.deepEqual(
    items.map((item) => item.danger),
    [false, false, true],
  );
});

test("someone who may only see the event gets no menu", () => {
  assert.deepEqual(eventMenuItems(editor, false), []);
});

test("History is offered only to those who may see it", () => {
  assert.deepEqual(
    eventMenuItems(owner, false).map((item) => item.action),
    ["edit-event", "delete-event"],
  );
});

test("an event still being saved has no menu", () => {
  assert.deepEqual(eventMenuItems({ ...owner, pending: true }, true), []);
});
