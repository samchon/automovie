import assert from "node:assert/strict";
import { test } from "vitest";

import { PHOTO_MODEL_SET } from "./PHOTO_MODEL_SET";
import { readPhotoModelSet } from "./readPhotoModelSet";

test("the packaged set survives a round trip through its JSON form", () => {
  assert.deepEqual(readPhotoModelSet(JSON.parse(JSON.stringify(PHOTO_MODEL_SET))), PHOTO_MODEL_SET);
});

test("a set names the place of its first fault", () => {
  const file = { name: "horse.onnx", bytes: 8, sha256: "0".repeat(64) };
  const spec = {
    id: "horse", engine: "engines/horse.js", reads: "photo",
    graphs: { pose: { folder: "horse/1", files: [file] } },
  };
  assert.doesNotThrow(() => readPhotoModelSet({ detectors: [spec] }));
  assert.doesNotThrow(() => readPhotoModelSet({ detectors: [] }));
  for (const [value, place] of [
    [null, /The set/],
    [{ detectors: {} }, /at detectors/],
    [{ detectors: [spec, spec] }, /detectors\[1\]\.id/],
    [{ detectors: [{ ...spec, engine: "https://other.test/x.js" }] }, /\.engine/],
    [{ detectors: [{ ...spec, reads: "video" }] }, /\.reads/],
    [{ detectors: [{ ...spec, points: { withers: -1 } }] }, /points\.withers/],
    [{ detectors: [{ ...spec, graphs: { pose: { folder: "../horse", files: [file] } } }] }, /pose\.folder/],
    [{ detectors: [{ ...spec, graphs: { pose: { folder: "horse", files: [] } } }] }, /pose\.files/],
    [{ detectors: [{ ...spec, graphs: { pose: { folder: "horse", files: [file, file] } } }] }, /files\[1\]\.name/],
    [{ detectors: [{ ...spec, graphs: { pose: { folder: "horse", files: [{ ...file, sha256: "0" }] } } }] }, /sha256/],
  ] as const)
    assert.throws(() => readPhotoModelSet(value), place);
});
