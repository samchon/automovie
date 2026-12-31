import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { PHOTO_MODEL_SET } from "../photo-model/PHOTO_MODEL_SET";
import { findPhotoSegmenter } from "./findPhotoSegmenter";
import { runPhotoSegment } from "./runPhotoSegment";

test("a missing segmentation runtime reports the same-origin address and pre-abort starts no load", async () => {
  vi.stubGlobal("location", new URL("https://example.org/demo/"));
  try {
    const frame: ImageData = {
      width: 1, height: 1, data: new Uint8ClampedArray(4), colorSpace: "srgb",
    };
    const spec = findPhotoSegmenter(PHOTO_MODEL_SET, "hair");
    await assert.rejects(runPhotoSegment(frame, "absent/", spec, "cpu"),
      /https:\/\/example\.org\/demo\/absent\/PhotoRuntime\.js/u);
    await assert.rejects(runPhotoSegment(frame, "absent/", spec, "cpu", AbortSignal.abort()), { name: "AbortError" });
    await assert.rejects(runPhotoSegment(frame, "https://elsewhere.test", spec, "cpu"), /Invalid photo model/u);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("a set without segmenters keeps the packaged one, and an unknown name is refused", () => {
  assert.equal(findPhotoSegmenter({ detectors: [] }, "hair"), PHOTO_MODEL_SET.segmenters![0]);
  assert.throws(() => findPhotoSegmenter({ detectors: [] }, "sky"), /no segmenter sky; it has hair/);
  assert.throws(() => findPhotoSegmenter({ detectors: [], segmenters: [] }, "hair"), /it has none/);
});
