import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPhotoWorker } from "./IPhotoWorker";
import type { IPhotoWorkerRequest } from "./IPhotoWorkerRequest";
import { openPhotoDetector } from "./openPhotoDetector";
import { openPhotoWorker } from "./openPhotoWorker";

const ROOT: string = "https://automovie.dev/demo/models/photo/";

test("a detection cannot be mistaken for a worker startup acknowledgement", async () => {
  let stops: number = 0;
  const worker: IPhotoWorker = Object.assign(new EventTarget(), {
    terminate(): void { ++stops; },
    postMessage(): void {
      worker.dispatchEvent(new MessageEvent("message", { data: {
        success: true, value: { backend: "cpu", width: 1, height: 1, instances: [], face: null, person: null },
      } }));
    },
  });
  const result = await openPhotoWorker(worker,
    { type: "open", models: ROOT, backend: "cpu", set: { detectors: [] } }, new AbortController().signal);
  assert.ok(!result.success && result.reason === "detector");
  assert.equal(stops, 1);
});

test("an idle subject releases its worker immediately on close", async () => {
  let stops: number = 0;
  const worker: IPhotoWorker = Object.assign(new EventTarget(), {
    terminate(): void { ++stops; },
    postMessage(): void {
      worker.dispatchEvent(new MessageEvent("message", { data: { success: true, value: null } }));
    },
  });
  const result = await openPhotoDetector((signal: AbortSignal) =>
    openPhotoWorker(worker, { type: "open", models: ROOT, backend: "cpu", set: { detectors: [] } }, signal));
  assert.ok(result.success);
  result.value.close();
  assert.equal(stops, 1);
});

test("cancelling a graph terminates the worker and unblocks the next subject", async () => {
  let starts: number = 0;
  let stops: number = 0;
  let began!: () => void;
  const active: Promise<void> = new Promise<void>((resolve) => { began = resolve; });
  const worker: IPhotoWorker = Object.assign(new EventTarget(), {
    terminate(): void { ++stops; },
    postMessage(request: IPhotoWorkerRequest): void {
      if (request.type === "open") {
        worker.dispatchEvent(new MessageEvent("message", { data: { success: true, value: null } }));
      } else {
        ++starts;
        began();
      }
    },
  });
  const result = await openPhotoDetector((signal: AbortSignal) =>
    openPhotoWorker(worker, { type: "open", models: ROOT, backend: "cpu", set: { detectors: [] } }, signal));
  assert.ok(result.success);
  const abort: AbortController = new AbortController();
  const first = result.value.detect(new Blob(), { bytes: 20, pixels: 10 }, null, abort.signal);
  const next = result.value.detect(new Blob(), { bytes: 20, pixels: 10 }, null);
  await active;
  abort.abort();
  await Promise.all([first, next].map((pending) => assert.rejects(pending, { name: "AbortError" })));
  result.value.close();
  const failure = await openPhotoDetector(async () => ({
    success: false, reason: "backend", message: "unavailable",
  }));
  assert.ok(!failure.success && failure.reason === "backend");
  assert.equal(starts, 1);
  assert.equal(stops, 1);
});

test("a worker startup error cannot leak the file name or retain its session", async () => {
  let stops: number = 0;
  const worker: IPhotoWorker = Object.assign(new EventTarget(), {
    terminate(): void { ++stops; },
    postMessage(): void { throw new Error("private name"); },
  });
  const result = await openPhotoWorker(worker,
    { type: "open", models: ROOT, backend: "webgl", set: { detectors: [] } }, new AbortController().signal);
  assert.ok(!result.success && result.reason === "detector");
  assert.doesNotMatch(result.message, /private/);
  assert.equal(stops, 1);
});
