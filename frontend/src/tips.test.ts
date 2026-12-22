import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// tips.ts moves an element's `title` to `data-tip` the first time a pointer reaches it, so a
// style that only matches `[title]` stops applying mid-use (the larger tap area of an input dot
// on a phone went that way).
test("a style that matches an element by its title also matches it by data-tip", () => {
  const css = readFileSync(new URL("../input.css", import.meta.url), "utf8");
  const titleOnly = css
    .replaceAll(":is([title], [data-tip])", "")
    .match(/\[title[^\]]*\]/g);
  assert.equal(titleOnly, null);
});
