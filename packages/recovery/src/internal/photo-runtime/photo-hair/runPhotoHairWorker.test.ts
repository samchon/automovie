import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { runPhotoHairWorker } from "./runPhotoHairWorker";

test("a legacy directory without the hair worker rejects and releases its worker", async () => {
  const calls: string[] = [];
  let stops: number = 0;
  class MissingModule {
    public onerror?: () => void;
    public constructor(url: URL) {
      calls.push(url.href);
    }
    public postMessage(): void {
      queueMicrotask(() => this.onerror?.());
    }
    public terminate(): void {
      ++stops;
    }
  }
  vi.stubGlobal("location", new URL("https://example.org/demo/"));
  vi.stubGlobal("Worker", MissingModule);
  try {
    const frame: ImageData = {
      width: 512, height: 512, data: new Uint8ClampedArray(512 * 512 * 4), colorSpace: "srgb",
    };
    await assert.rejects(runPhotoHairWorker(frame, "models/photo/"), /Hair segmentation failed/);
    // The old PhotoHair.js is an importable module with no message handler.
    assert.deepEqual(calls, ["https://example.org/demo/models/photo/PhotoHairWorker-v1.js"]);
    assert.equal(stops, 1);
  } finally {
    vi.unstubAllGlobals();
  }
});
