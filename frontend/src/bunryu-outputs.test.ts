import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

import {
  bunryuOutputJson,
  bunryuOutputsJson,
  withLink,
} from "./bunryu-outputs.ts";
import type { OutputSide } from "./bunryu-outputs.ts";
import { buildSrtUrl } from "../../supabase/functions/_shared/platforms.ts";
import type {
  Destination,
  SrtSettings,
} from "../../supabase/functions/_shared/platforms.ts";

// Shared with bunryu (its test/fixtures/key-vault-clipboard-vectors.json), whose Paste must
// accept each of these. A change here goes to both files.
interface ClipboardVector {
  description: string;
  copy: "all" | "one";
  side: OutputSide;
  srt?: SrtSettings;
  destinations: [CopiedDestination, ...CopiedDestination[]];
  clipboard: unknown;
}
type CopiedDestination = Destination & { name: string; link?: string };

const { vectors } = JSON.parse(
  fs.readFileSync(
    new URL("./bunryu-clipboard-vectors.json", import.meta.url),
    "utf8",
  ),
) as { vectors: ClipboardVector[] };

for (const vector of vectors) {
  test(`clipboard vector: ${vector.description}`, () => {
    const { copy, side, destinations, srt } = vector;
    const text =
      copy === "all"
        ? bunryuOutputsJson(destinations, side)
        : bunryuOutputJson(destinations[0], side);
    assert.deepEqual(JSON.parse(text), vector.clipboard);
    if (srt) assert.equal(buildSrtUrl(srt), destinations[0].streamKey);
  });
}

const youtube = {
  name: "Hindi YouTube",
  platform: "yt",
  streamKey: "abcd-1234",
  backupPlatform: "yt",
  backupStreamKey: "abcd-1234",
  link: "https://youtu.be/x",
};
const instagram = {
  name: "Hindi Instagram",
  platform: "ig",
  streamKey: "k?s_prp=abc",
  backupPlatform: "",
  backupStreamKey: "",
};
const facebook = {
  name: "Hindi Facebook",
  platform: "fb",
  streamKey: "FB-main",
  backupPlatform: "fb",
  backupStreamKey: "FB-backup",
};

test("copies backup links, leaving out destinations with none", () => {
  const outputs = JSON.parse(
    bunryuOutputsJson([youtube, instagram, facebook], "backup"),
  ) as { name: string; url: string }[];
  assert.deepEqual(
    outputs.map((o) => [o.name, o.url]),
    [
      ["Hindi YouTube", "rtmp://b.rtmp.youtube.com/live2?backup=1/abcd-1234"],
      ["Hindi Facebook", "rtmps://live-api-s.facebook.com:443/rtmp/FB-backup"],
    ],
  );
  assert.deepEqual(withLink([instagram], "backup"), []);
});

test("copying one destination with no link on that side copies nothing", () => {
  assert.equal(bunryuOutputJson(instagram, "backup"), "");
});

test("an empty selection copies an empty list", () => {
  assert.equal(bunryuOutputsJson([], "main"), "[]");
});
