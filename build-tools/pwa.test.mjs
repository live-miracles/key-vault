import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";

import { root, stampServiceWorker } from "./build.mjs";
import {
  UPDATE_REMINDER_INTERVAL_MS,
  createUpdateReminder,
  newVersionReady,
  watchForControllerChange,
} from "../frontend/src/pwa.ts";

const frontend = path.join(root, "frontend");
const read = (file) => readFileSync(path.join(frontend, file), "utf8");
const manifest = JSON.parse(read("manifest.webmanifest"));

// A PNG's width and height are in its first chunk.
function pngSize(file) {
  const bytes = readFileSync(path.join(frontend, file));
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

test("the manifest has what Chrome needs to offer an install", () => {
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.name && manifest.short_name);
  assert.ok(manifest.start_url && manifest.scope);
  const sizes = manifest.icons.map((icon) => icon.sizes);
  assert.ok(sizes.includes("192x192") && sizes.includes("512x512"));
  assert.ok(manifest.icons.some((icon) => icon.purpose === "maskable"));
});

test("every icon in the manifest exists at the size it claims", () => {
  for (const icon of manifest.icons.filter(
    (item) => item.type === "image/png",
  )) {
    const [width, height] = pngSize(icon.src);
    assert.equal(`${width}x${height}`, icon.sizes, icon.src);
  }
  assert.deepEqual(pngSize("icons/apple-touch-icon.png"), [180, 180]);
});

test("the page links the manifest, the touch icon and a theme color", () => {
  const html = read("index.html");
  assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
  assert.match(html, /rel="apple-touch-icon"/);
  assert.match(
    html,
    new RegExp(`name="theme-color" content="${manifest.theme_color}"`),
  );
});

test("the build id is written into the service worker, and a missing placeholder fails", () => {
  const stamped = stampServiceWorker(read("sw.js"), "abc123");
  assert.ok(!stamped.includes("__BUILD_ID__"));
  assert.match(stamped, /const BUILD_ID = "abc123";/);
  assert.throws(
    () => stampServiceWorker("nothing to replace", "abc123"),
    /__BUILD_ID__/,
  );
});

// Runs sw.js with just enough of a worker around it to collect its listeners.
function loadWorker() {
  const listeners = {};
  const self = {
    location: new URL("https://vault.example/sw.js"),
    registration: { scope: "https://vault.example/" },
    addEventListener: (type, listener) => (listeners[type] = listener),
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() },
  };
  const cache = {
    match: async () => undefined,
    put: async () => {},
    addAll: async () => {},
  };
  const caches = {
    open: async () => cache,
    keys: async () => [],
    delete: async () => true,
  };
  const fetched = [];
  const fetch = async (request) => {
    fetched.push(request.url);
    return { ok: true, clone: () => ({}) };
  };
  vm.runInNewContext(read("sw.js"), { self, caches, fetch, URL, Promise });
  return { listeners, fetched };
}

function dispatchFetch(listeners, url, method = "GET") {
  let handled;
  listeners.fetch({
    request: { url, method, mode: "cors" },
    respondWith: (promise) => (handled = promise),
  });
  return handled;
}

test("the service worker leaves the API and every non-GET request to the network", () => {
  const { listeners } = loadWorker();
  assert.equal(
    dispatchFetch(
      listeners,
      "https://abcdefgh.supabase.co/functions/v1/api/getKeys",
    ),
    undefined,
    "a cross-origin call (Supabase) is never touched",
  );
  assert.equal(
    dispatchFetch(listeners, "https://vault.example/app.js", "POST"),
    undefined,
    "only GET is ever handled",
  );
});

test("the service worker serves the app from its own origin", async () => {
  const { listeners, fetched } = loadWorker();
  const handled = dispatchFetch(listeners, "https://vault.example/app.js");
  assert.ok(handled, "a same-origin GET is handled");
  await Promise.resolve(handled);
  assert.deepEqual(fetched, ["https://vault.example/app.js"]);
});

function fakeSource(controller) {
  const listeners = [];
  const source = {
    controller,
    addEventListener: (_type, listener) => listeners.push(listener),
  };
  return { source, fire: () => listeners.forEach((listener) => listener()) };
}

test("the first install is not an update, a replacement worker is, and only once", () => {
  const first = fakeSource(null);
  let firstCalls = 0;
  watchForControllerChange(first.source, () => firstCalls++);
  first.source.controller = {};
  first.fire();
  assert.equal(
    firstCalls,
    0,
    "the worker claiming a new page offers no reload",
  );

  const later = fakeSource({});
  let laterCalls = 0;
  watchForControllerChange(later.source, () => laterCalls++);
  later.fire();
  later.fire();
  assert.equal(
    laterCalls,
    1,
    "a worker replacing the old one offers a reload once",
  );
});

test('"Later" snoozes the update banner for an hour, then it comes back', () => {
  let clock = 1_000;
  const dismissers = [];
  const reminder = createUpdateReminder(
    (onDismiss) => dismissers.push(onDismiss),
    () => clock,
  );
  reminder.check();
  assert.equal(dismissers.length, 0, "an up-to-date page is never reminded");
  reminder.markStale();
  reminder.markStale();
  assert.equal(dismissers.length, 1, "shown once when the page goes stale");
  clock += UPDATE_REMINDER_INTERVAL_MS * 3;
  reminder.check();
  assert.equal(dismissers.length, 1, "not stacked while it is still on screen");
  dismissers[0]();
  clock += UPDATE_REMINDER_INTERVAL_MS - 1;
  reminder.check();
  assert.equal(dismissers.length, 1, "stays away for the full hour");
  clock += 1;
  reminder.check();
  assert.equal(dismissers.length, 2, "comes back after an hour");
});

// A registration whose update() runs `onUpdate`, which may start an install.
function fakeRegistration(onUpdate = () => {}) {
  const registration = {
    installing: null,
    waiting: null,
    update: async () => onUpdate(registration),
  };
  return registration;
}

test("a page that already has a newer version asks for no check", async () => {
  const reminder = createUpdateReminder(() => {});
  reminder.markStale();
  const registration = fakeRegistration(() => assert.fail("no check needed"));
  assert.equal(await newVersionReady(reminder, registration, 10), true);
});

test("a newer version found when asked, and taking over in time, is ready", async () => {
  const reminder = createUpdateReminder(() => {});
  const registration = fakeRegistration((reg) => {
    reg.installing = {};
    setTimeout(() => reminder.markStale(), 1);
  });
  assert.equal(await newVersionReady(reminder, registration, 1000), true);
});

test("a newer version that takes over while the check runs is ready", async () => {
  const reminder = createUpdateReminder(() => {});
  const registration = fakeRegistration(() => reminder.markStale());
  assert.equal(await newVersionReady(reminder, registration, 10), true);
});

test("a newer version that does not take over in time is not ready", async () => {
  const reminder = createUpdateReminder(() => {});
  const registration = fakeRegistration((reg) => {
    reg.waiting = {};
  });
  assert.equal(await newVersionReady(reminder, registration, 5), false);
});

test("no newer version, or a check that fails offline, is not ready", async () => {
  const reminder = createUpdateReminder(() => {});
  assert.equal(await newVersionReady(reminder, fakeRegistration(), 5), false);
  const offline = {
    installing: null,
    waiting: null,
    update: () => Promise.reject(new TypeError("Failed to fetch")),
  };
  assert.equal(await newVersionReady(reminder, offline, 5), false);
});

test("the page has the update banner the script shows", () => {
  const html = read("index.html");
  for (const id of ["update-banner", "update-reload-btn", "update-later-btn"]) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
});
