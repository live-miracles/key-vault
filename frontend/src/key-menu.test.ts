import assert from "node:assert/strict";
import test from "node:test";

import { keyMenu } from "./key-menu.ts";

const key = {
  canChange: true,
  name: "YouTube <Hindi>",
  main: "rtmp://a.test/live/k",
  backup: "rtmp://b.test/live/k",
  watchLink: "https://youtu.be/x",
};

test("someone who may change a destination gets copy, edit and delete", () => {
  const { copy, manage } = keyMenu(key);
  assert.deepEqual(
    copy.map((item) => item.type),
    ["name", "watch-link", "main-url", "backup-url", "main", "backup"],
  );
  assert.deepEqual(
    manage.map((item) => item.action),
    ["edit-key-by-id", "delete-key-by-id"],
  );
  assert.deepEqual(
    manage.map((item) => item.danger),
    [false, true],
  );
});

test("someone who may not change a destination can only copy", () => {
  const { copy, manage } = keyMenu({ ...key, canChange: false });
  assert.equal(copy.length, 6);
  assert.deepEqual(manage, []);
});

test("a link that is not there is not offered", () => {
  const { copy } = keyMenu({ ...key, backup: "", watchLink: "" });
  assert.deepEqual(
    copy.map((item) => item.type),
    ["name", "main-url", "main"],
  );
});

test("a destination still being saved has no menu", () => {
  assert.deepEqual(keyMenu({ ...key, pending: true }), {
    copy: [],
    manage: [],
  });
});
