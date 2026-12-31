import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { buffer } from "node:stream/consumers";
import { gunzipSync, gzipSync } from "node:zlib";
import { test, vi } from "vitest";

import { compressedBake } from "../../scripts/bake";
import { bakedFile } from "./bakedFile";

test("a browser reads the value that the build wrote, with its maps and buffers", async (): Promise<void> => {
  const value = {
    id: "walk",
    drawings: new Map([["walker", { model: { id: "walker" } }]]),
    positions: new Float32Array([0, 1.5, -2]),
    end: null,
  };
  const bytes = await buffer(compressedBake(value));
  assert.deepEqual(new Uint8Array(gunzipSync(bytes)), AutoMovieGeometryPlainContentOperations.encodePlainContent(value).bytes);
  assert.deepEqual(await bakedFile.read(new Blob([new Uint8Array(bytes)])), value);
});

test("a baked drawing crosses gzip output chunks without a second read of the source", async () => {
  const positions = Float32Array.from({ length: 65536 }, (_, i) => i);
  let reads = 0;
  const stream = compressedBake({ get positions() { ++reads; return positions; } });
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  for await (const chunk of stream) chunks.push(new Uint8Array(chunk));
  assert.ok(chunks.length > 1);
  assert.equal(reads, 1);
  assert.deepEqual(await bakedFile.read(new Blob(chunks)), { positions });
});

test("an abandoned motion does not return a decoded view", async () => {
  const bytes = await buffer(compressedBake({ id: "move" }));
  const controller = new AbortController();
  const reading = bakedFile.read(new Blob([new Uint8Array(bytes)]), controller.signal);
  controller.abort();
  await assert.rejects(reading, { name: "AbortError" });
});

test("a selected person streams directly from the response and cancels a superseded download", async () => {
  const model = { id: "selected", positions: new Float32Array([1, 2, 3]) };
  const bytes = await buffer(compressedBake(model));
  let buffered = 0;
  class Download extends Response {
    override blob(): Promise<Blob> {
      ++buffered;
      return super.blob();
    }
  }
  let cancelled = 0;
  const started = Promise.withResolvers<void>();
  const pending = new Download(new ReadableStream({
    pull() { started.resolve(); },
    cancel() { ++cancelled; },
  }, { highWaterMark: 0 }));
  const selected = new Download(new ReadableStream({
    start(controller) {
      controller.enqueue(bytes.subarray(0, 1));
      controller.enqueue(bytes.subarray(1));
      controller.close();
    },
  }));
  vi.stubGlobal("fetch", async (url: string) => url === "/baked/people/selected.bin" ? selected : pending);
  try {
    assert.deepEqual(await bakedFile.load("people", "selected"), model);
    assert.equal(buffered, 0);
    const controller = new AbortController();
    const loading = bakedFile.load("people", "previous", controller.signal);
    await started.promise;
    controller.abort();
    await assert.rejects(loading, { name: "AbortError" });
    assert.equal(cancelled, 1);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("a failed artifact response rejects with its status", async (): Promise<void> => {
  vi.stubGlobal("fetch", async () => new Response("missing", { status: 503 }));
  try {
    await assert.rejects(bakedFile.load("motions", "walk"), /The site answered 503 for walk\./u);
  } finally {
    vi.unstubAllGlobals();
  }
});

test("invalid compressed or decoded artifact bytes reject", async (): Promise<void> => {
  await assert.rejects(bakedFile.read(new Blob([new Uint8Array([1, 2, 3])])));
  const compressed = gzipSync(new Uint8Array([0xff, 0xff, 0xff, 0xff]));
  await assert.rejects(bakedFile.read(new Blob([new Uint8Array(compressed)])));
});
