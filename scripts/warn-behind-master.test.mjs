import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
  new URL("./warn-behind-master.mjs", import.meta.url),
);

// Git hooks set GIT_DIR and the like, which would point these commands at this repository.
const env = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")),
);

test("a session is told how far its branch is behind GitHub, and when that is unknown", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "behind-master-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const origin = path.join(dir, "origin");
  const clone = path.join(dir, "clone");
  const git = (cwd, ...args) =>
    execFileSync("git", args, { cwd, env, stdio: "pipe", encoding: "utf8" });
  const commit = (message) =>
    git(
      origin,
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@example.test",
      "-c",
      "commit.gpgsign=false",
      "commit",
      "-q",
      "--allow-empty",
      "-m",
      message,
    );
  const run = () =>
    execFileSync(process.execPath, [script], {
      cwd: clone,
      env,
      encoding: "utf8",
    });

  git(dir, "init", "-q", "-b", "master", origin);
  commit("one");
  git(dir, "clone", "-q", origin, clone);
  assert.equal(run(), "");

  commit("two");
  commit("three");
  const before = git(clone, "rev-parse", "HEAD");
  assert.match(run(), /^master is 2 commit\(s\) behind origin\/master\./);
  assert.equal(git(clone, "rev-parse", "HEAD"), before);

  rmSync(origin, { recursive: true, force: true });
  assert.match(run(), /Could not fetch origin/);
});
