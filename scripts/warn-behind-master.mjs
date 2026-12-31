/**
 * Claude Code runs this when a session starts (`.claude/settings.json`), and
 * what it prints goes into the agent's context. Work built on an old master
 * has to be merged and rechecked at push time, so it says so at the start.
 *
 * It only fetches and reports. It never changes the working tree, and never
 * stops a session from starting.
 */
import { execFileSync } from "node:child_process";

const FETCH_TIMEOUT_MS = 10_000;

/** @param {...string} args */
const git = (...args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    timeout: FETCH_TIMEOUT_MS,
    // Fail instead of waiting for a password nobody can type.
    env: {
      ...process.env,
      GIT_TERMINAL_PROMPT: "0",
      GIT_SSH_COMMAND: "ssh -o BatchMode=yes",
    },
  }).trim();

let fetched = true;
try {
  git("fetch", "--quiet", "origin", "master");
} catch {
  fetched = false;
}

try {
  const behind = Number(git("rev-list", "--count", "HEAD..origin/master"));
  const branch = git("branch", "--show-current") || "The detached HEAD";
  if (behind > 0) {
    console.log(
      `${branch} is ${behind} commit(s) behind origin/master. Bring it up to date before reading or changing code (on a clean master: git pull --ff-only).`,
    );
  }
  if (!fetched) {
    console.log(
      "Could not fetch origin, so master may be further behind GitHub than it looks. Fetch again before changing code.",
    );
  }
} catch {
  // Not a clone of the repository with an origin/master: nothing to compare.
}
