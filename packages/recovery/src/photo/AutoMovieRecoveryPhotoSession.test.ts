import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, beforeEach, test, vi } from "vitest";

import { AutoMovieRecoveryPhotoSession } from "./AutoMovieRecoveryPhotoSession";
import { PhotoDetector } from "./runtime/PhotoDetector";
import type { IPhotoEngine } from "./runtime/structures/IPhotoEngine";

const SET = { detectors: [{ id: "face", engine: "fixture", reads: "region", graphs: {} }] } as const;
const root = "https://example.org/demo/models/PhotoRuntime.js";
const calls: string[] = [];
let failure: "backend" | "model" | undefined;
let cancel: (() => void) | undefined;
let hooks: ReturnType<typeof registerHooks>;

const engine: IPhotoEngine = {
  async open({ backend }) {
    calls.push(backend);
    if (failure || backend === "absent")
      return { success: false, reason: failure ?? "backend", message: "no" };
    return {
      success: true,
      value: {
        async detect(image) {
          calls.push("read " + image.width);
          if (cancel) setTimeout(cancel, 0);
          return { success: true, value: [] };
        },
        close() { calls.push("close"); },
      },
    };
  },
};

beforeEach(() => {
  calls.length = 0;
  failure = undefined;
  cancel = undefined;
  vi.stubGlobal("location", new URL("https://example.org/demo/"));
  vi.stubGlobal("photoEngines", { fixture: engine });
  // Only the installed HTTP asset is supplied by the host. Exercise the real SDK session.
  hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier !== root) return next(specifier, context);
      return { shortCircuit: true, url: "data:text/javascript,export default {engines:globalThis.photoEngines}" };
    },
  });
  vi.stubGlobal("createImageBitmap", async () => ({
    width: 4, height: 3, close() { calls.push("released"); },
  }));
  vi.stubGlobal("OffscreenCanvas", class {
    public getContext() {
      return { drawImage() {}, getImageData: (_x: number, _y: number, width: number) => ({ width }) };
    }
  });
});

afterEach(() => {
  hooks.deregister();
  vi.unstubAllGlobals();
});

function session(backends: string[], bytes?: number): AutoMovieRecoveryPhotoSession {
  return new AutoMovieRecoveryPhotoSession("models", { bytes }, backends, { detectors: [...SET.detectors] });
}

const one = { left: 0, top: 0, width: 1, height: 1 };
const two = { ...one, left: 1, width: 2 };

test("local detection keeps the submitted model, regions and limits while queued", async () => {
  const detectors = [...SET.detectors];
  const opening = PhotoDetector.open("models", "cpu", undefined, { detectors });
  detectors.length = 0;
  const opened = await opening;
  assert.ok(opened.success);
  const budget = { bytes: 100 };
  const region = { ...one };
  const read = opened.value.detect(new Blob(["photo"]), budget, [region]);
  region.width = 2;
  budget.bytes = 0;
  try {
    assert.ok((await read).success);
  } finally {
    opened.value.close();
  }
  assert.deepEqual(calls, ["cpu", "read 1", "released", "close"]);
});

test("local detection stays with the successful backend, reuses its graphs and releases them on clear", async () => {
  const subject = session(["absent", "b"]);
  for (let i = 0; i < 2; ++i) {
    const result = await subject.read(new Blob(["photo"]), one);
    assert.ok(result.success && result.value.backend === "b");
  }
  subject.close();
  subject.close();
  assert.deepEqual(calls, ["absent", "b", "read 1", "released", "read 1", "released", "close"]);
  assert.ok((await subject.read(new Blob(), null)).success);
  subject.close();
  assert.deepEqual(calls.slice(7), ["b", "released", "close"]);
});

test("local detection stops on a model refusal or the last backend failure", async () => {
  for (const reason of ["backend", "model"] as const) {
    failure = reason;
    calls.length = 0;
    assert.deepEqual(await session(["a", "b"]).read(new Blob(), null),
      { success: false, reason, message: "face: no" });
    assert.deepEqual(calls, reason === "backend" ? ["a", "b"] : ["a"]);
  }
});

test("local detection refuses missing backends, excess bytes and concurrent reads before decoding", async () => {
  const file = new Blob(["four"]);
  const absent = await session([]).read(file, null);
  assert.ok(!absent.success && absent.reason === "backend");
  const refused = await session(["a"], 3).read(file, null);
  assert.ok(!refused.success && refused.reason === "budget");
  assert.deepEqual(calls, []);
  const subject = session(["a"]);
  const first = subject.read(file, null);
  const busy = await subject.read(file, one);
  assert.ok(!busy.success && busy.reason === "busy");
  assert.ok((await first).success);
  for (const regions of [one, [one, two]]) assert.ok((await subject.read(file, regions)).success);
  subject.close();
  assert.deepEqual(calls, ["a", "released", "read 1", "released", "read 1", "read 2", "released", "close"]);
});

test("local detection processes cancellation between regions and suppresses stale answers", async () => {
  const subject = session(["a"]);
  cancel = () => subject.close();
  await assert.rejects(subject.read(new Blob(), [one, two]), { name: "AbortError" });
  cancel = undefined;
  assert.ok((await subject.read(new Blob(), one)).success);
  subject.close();
  assert.deepEqual(calls, ["a", "read 1", "released", "close", "a", "read 1", "released", "close"]);
});

test("local segmentation stops on cancellation, releases the model and keeps the caller's pixels", async () => {
  const controller = new AbortController();
  cancel = () => controller.abort(new Error("another photo"));
  const image: ImageData = { width: 1, height: 1, data: new Uint8ClampedArray([1, 2, 3, 255]), colorSpace: "srgb" };
  const set = { detectors: [], segmenters: [{ id: "test", engine: "fixture", graphs: {}, classes: ["a", "b"] }] };
  await assert.rejects(PhotoDetector.segment("test", image, "models", controller.signal, set), /another photo/);
  assert.deepEqual([...image.data], [1, 2, 3, 255]);
  const next = session(["b"]);
  assert.ok((await next.read(new Blob(), null)).success);
  next.close();
  assert.deepEqual(calls, ["cpu", "read 1", "close", "b", "released", "close"]);
});

test("local segmentation passes on the model refusal without reading the image", async () => {
  failure = "model";
  const frame: ImageData = { width: 2, height: 1, data: new Uint8ClampedArray(8), colorSpace: "srgb" };
  const set = { detectors: [], segmenters: [{ id: "test", engine: "fixture", graphs: {}, classes: ["a", "b"] }] };
  await assert.rejects(PhotoDetector.segment("test", frame, "models", undefined, set), /test: no/u);
  assert.deepEqual(calls, ["cpu"]);
});
