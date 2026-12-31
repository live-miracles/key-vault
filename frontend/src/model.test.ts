import assert from "node:assert/strict";
import test from "node:test";

import type { RoleType } from "../../supabase/functions/_shared/types.ts";
import { compareRoles } from "./roles.ts";
import {
  emptyData,
  eventKeysOf,
  hasMissingInput,
  inputName,
  inputsOf,
} from "./model.ts";
import type { InputItem, KeyItem, LoadedData, RoleItem } from "./model.ts";
import { listEventInputs, resolveInputFilter } from "./overview.ts";

const inputItem = (
  id: string,
  event: string,
  name: string,
  position: number,
): InputItem => ({ id, event, name, position, canAddKeys: false });

const keyItem = (
  id: string,
  event: string,
  inputId: string,
  name: string,
): KeyItem => ({
  id,
  event,
  input: inputId,
  name,
  platform: "yt",
  streamKey: "",
  backupPlatform: "",
  backupStreamKey: "",
  link: "",
  remarks: "",
  updatedBy: "",
  updatedAction: "",
  updatedAt: "",
  canChange: false,
});

const data: LoadedData = {
  ...emptyData(),
  inputs: [
    inputItem("L2", "E1", "German", 2),
    inputItem("L1", "E1", "English", 1),
    inputItem("", "E1", "No id", 3),
    inputItem("L3", "E1", "", 4),
    inputItem("L4", "E2", "Tamil", 1),
    inputItem("L5", "E2", "English", 2),
  ],
  keys: [
    keyItem("K1", "E1", "L2", "b"),
    keyItem("K2", "E1", "L1", "a"),
    keyItem("K3", "E2", "L5", "c"),
  ],
};

test("returns clean, ordered inputs and resolves labels", () => {
  assert.deepEqual(
    inputsOf(data, "E1").map((i) => i.id),
    ["L1", "L2"],
  );
  // Another event has its own list.
  assert.deepEqual(
    inputsOf(data, "E2").map((i) => i.id),
    ["L4", "L5"],
  );
  assert.deepEqual(inputsOf(data, "E3"), []);
  assert.equal(inputName(data, "L2"), "German");
  assert.equal(inputName(data, "L9"), "L9");
  assert.equal(hasMissingInput(data, "L9"), true);
  assert.equal(hasMissingInput(data, "L1"), false);
});

test("the destinations of an event come grouped by its input order", () => {
  assert.deepEqual(
    eventKeysOf(data, "E1").map((k) => k.id),
    ["K2", "K1"],
  );
  assert.deepEqual(eventKeysOf(data, "E3"), []);
});

test("the list holds the event's own inputs in its order, even those with no destination yet", () => {
  assert.deepEqual(listEventInputs(data, "E1", []), ["L1", "L2"]);
  // Each event has its own order: here Tamil comes first.
  assert.deepEqual(listEventInputs(data, "E2", []), ["L4", "L5"]);
});

test("a destination pointing at an input the event does not have is still listed, last", () => {
  const keys = [{ input: "L9" }, { input: "L2" }];
  assert.deepEqual(listEventInputs(data, "E1", keys), ["L1", "L2", "L9"]);
});

test("the list opens on All unless the wanted input is in it", () => {
  const ids = ["L1", "L2"];
  assert.equal(resolveInputFilter(ids, "L2"), "L2");
  assert.equal(resolveInputFilter(ids, null), "all");
  assert.equal(resolveInputFilter(ids, "all"), "all");
  // An input that was deleted, or belongs to another event, falls back to All.
  assert.equal(resolveInputFilter(ids, "L3"), "all");
  // An event with no inputs has nothing to choose.
  assert.equal(resolveInputFilter([], "L1"), "");
  assert.equal(resolveInputFilter([], null), "");
});

test("roles read editors first, and those who see every input before those limited to one", () => {
  const position = (id: string) => ({ L1: 1, L2: 2 })[id] ?? 0;
  const role = (
    email: string,
    type: RoleType,
    input: string | null,
  ): RoleItem => ({
    id: email,
    event: "E1",
    email,
    type,
    input,
    addedBy: "",
    canChange: false,
  });
  const roles = [
    role("viewer-l1@example.test", "viewer", "L1"),
    role("editor-l2@example.test", "editor", "L2"),
    role("editor-l1@example.test", "editor", "L1"),
    role("viewer-all@example.test", "viewer", null),
    role("editor-all@example.test", "editor", null),
  ];
  const sorted = roles
    .toSorted((a, b) => compareRoles(a, b, position))
    .map((r) => r.email);
  assert.deepEqual(sorted, [
    "editor-all@example.test",
    "editor-l1@example.test",
    "editor-l2@example.test",
    "viewer-all@example.test",
    "viewer-l1@example.test",
  ]);
});
