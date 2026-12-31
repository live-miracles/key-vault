import assert from "node:assert/strict";
import test from "node:test";

import { dropIndex, moveItem } from "./drag-reorder.ts";

// Four rows of 40 px with a 10 px gap.
const ROWS = [0, 50, 100, 150].map((top) => ({ top, height: 40 }));

test("an item stays where it is until it is over the middle of another", () => {
  assert.equal(dropIndex(ROWS, 1, 0), 1);
  assert.equal(dropIndex(ROWS, 1, 29), 1);
  assert.equal(dropIndex(ROWS, 1, 31), 2);
  assert.equal(dropIndex(ROWS, 1, -29), 1);
  assert.equal(dropIndex(ROWS, 1, -31), 0);
});

test("an item can pass several others, to either end", () => {
  assert.equal(dropIndex(ROWS, 0, 150), 3);
  assert.equal(dropIndex(ROWS, 3, -150), 0);
  assert.equal(dropIndex(ROWS, 3, -90), 1);
});

test("a dropped item is taken out and put in at its new place", () => {
  assert.deepEqual(moveItem(["a", "b", "c", "d"], 0, 2), ["b", "c", "a", "d"]);
  assert.deepEqual(moveItem(["a", "b", "c", "d"], 3, 1), ["a", "d", "b", "c"]);
});
