import assert from "node:assert/strict";
import test from "node:test";

import {
  bunryuOutputJson,
  bunryuOutputsJson,
  withLink,
} from "./bunryu-outputs.ts";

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

test("copies main links as the list bunryu pastes into a pipeline", () => {
  const outputs: unknown = JSON.parse(
    bunryuOutputsJson([youtube, facebook], "main"),
  );
  assert.deepEqual(outputs, [
    {
      name: "Hindi YouTube",
      videoEncoding: "copy",
      url: "rtmp://a.rtmp.youtube.com/live2/abcd-1234",
      audioEncoding: "copy",
      watchUrl: "https://youtu.be/x",
    },
    {
      name: "Hindi Facebook",
      videoEncoding: "copy",
      url: "rtmps://live-api-s.facebook.com:443/rtmp/FB-main",
      audioEncoding: "copy",
      watchUrl: "",
    },
  ]);
});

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

test("copying one destination brings its watch link", () => {
  assert.deepEqual(JSON.parse(bunryuOutputJson(youtube, "backup")), {
    name: "Hindi YouTube",
    url: "rtmp://b.rtmp.youtube.com/live2?backup=1/abcd-1234",
    watchUrl: "https://youtu.be/x",
  });
});

test("copying one destination with no link on that side copies nothing", () => {
  assert.equal(bunryuOutputJson(instagram, "backup"), "");
});

test("an empty selection copies an empty list", () => {
  assert.equal(bunryuOutputsJson([], "main"), "[]");
});
