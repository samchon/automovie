import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { PHOTO_MODEL_SET } from "../photo-model/PHOTO_MODEL_SET";
import { findPhotoSegmenter } from "./findPhotoSegmenter";
import { runPhotoSegmentWorker } from "./runPhotoSegmentWorker";

/** A photo of any proportions, which the old hair worker refused. */
const FRAME: ImageData = {
  width: 640, height: 360, data: new Uint8ClampedArray(640 * 360 * 4), colorSpace: "srgb",
};

interface IFake {
  onerror?: () => void;
  onmessage?: (event: { data: unknown }) => void;
}

async function run(answer: (worker: IFake, request: unknown) => void, signal?: AbortSignal): Promise<{ result: PromiseSettledResult<unknown>; urls: string[]; stops: number }> {
  const urls: string[] = [];
  let stops: number = 0;
  class FakeWorker implements IFake {
    public onerror?: () => void;
    public onmessage?: (event: { data: unknown }) => void;
    public constructor(url: URL) {
      urls.push(url.href);
    }
    public postMessage(request: unknown): void {
      queueMicrotask(() => answer(this, request));
    }
    public terminate(): void {
      ++stops;
    }
  }
  vi.stubGlobal("location", new URL("https://example.org/demo/"));
  vi.stubGlobal("Worker", FakeWorker);
  try {
    const [result] = await Promise.allSettled([
      runPhotoSegmentWorker(FRAME, "models/photo/", findPhotoSegmenter(PHOTO_MODEL_SET, "hair"), "cpu", signal),
    ]);
    return { result, urls, stops };
  } finally {
    vi.unstubAllGlobals();
  }
}

test("a directory without the segmenting worker rejects with its address and releases the worker", async () => {
  const { result, urls, stops } = await run((worker: IFake): void => worker.onerror?.());
  assert.deepEqual(urls, ["https://example.org/demo/models/photo/PhotoSegmentWorker.js"]);
  assert.equal(result.status, "rejected");
  assert.match(String((result as PromiseRejectedResult).reason), /PhotoSegmentWorker\.js did not run/);
  assert.equal(stops, 1);
});

test("the worker gets the photo and the model, and its failure keeps its message", async () => {
  const requests: unknown[] = [];
  const { result, stops } = await run((worker: IFake, request: unknown): void => {
    requests.push(request);
    worker.onmessage?.({ data: { success: false, reason: "model", message: "hair: a file is missing" } });
  });
  assert.deepEqual(requests, [{
    image: FRAME,
    models: "https://example.org/demo/models/photo/",
    spec: findPhotoSegmenter(PHOTO_MODEL_SET, "hair"),
    backend: "cpu",
  }]);
  assert.match(String((result as PromiseRejectedResult).reason), /hair: a file is missing/);
  assert.equal(stops, 1);
});

test("cancelling releases a worker that never answers", async () => {
  const controller: AbortController = new AbortController();
  const { result, stops } = await run((): void => controller.abort(new Error("another photo")), controller.signal);
  assert.match(String((result as PromiseRejectedResult).reason), /another photo/);
  assert.equal(stops, 1);
});

test("a set without segmenters keeps the packaged one, and an unknown name is refused", () => {
  assert.equal(findPhotoSegmenter({ detectors: [] }, "hair"), PHOTO_MODEL_SET.segmenters![0]);
  assert.throws(() => findPhotoSegmenter({ detectors: [] }, "sky"), /no segmenter sky; it has hair/);
  assert.throws(() => findPhotoSegmenter({ detectors: [], segmenters: [] }, "hair"), /it has none/);
});
