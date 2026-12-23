import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { afterEach, test, vi } from "vitest";

import type { IPhotoDetectorSpec } from "../../../photo/runtime/structures/IPhotoDetectorSpec";
import type { IPhotoEngine } from "../../../photo/runtime/structures/IPhotoEngine";
import type { IPhotoEngineRequest } from "../../../photo/runtime/structures/IPhotoEngineRequest";
import { openPhotoDetectors } from "./openPhotoDetectors";

const PAGE: string = "https://automovie.dev/demo/";
const FILES: Record<string, Uint8Array<ArrayBuffer>> = {
  "horse/1/pose.bin": new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]),
  "horse/1/classes.txt": new Uint8Array([9]),
};

function spec(id: string, damage: boolean = false): IPhotoDetectorSpec {
  return {
    id,
    engine: "fake",
    reads: "photo",
    options: { gait: "trot" },
    graphs: {
      pose: {
        folder: "horse/1",
        files: Object.entries(FILES).map(([path, bytes]) => ({
          name: path.slice("horse/1/".length),
          bytes: bytes.length,
          sha256: damage ? "0".repeat(64) : createHash("sha256").update(bytes).digest("hex"),
        })),
      },
    },
  };
}

function serve(): void {
  vi.stubGlobal("fetch", async (url: URL): Promise<Response> => {
    const bytes = FILES[url.href.slice((PAGE + "models/").length)];
    return bytes ? new Response(bytes) : new Response(null, { status: 404 });
  });
}

afterEach(() => { vi.unstubAllGlobals(); });

test("a detector of another subject opens with its files by role and its options", async () => {
  serve();
  const requests: IPhotoEngineRequest[] = [];
  const engine: IPhotoEngine = {
    async open(request) {
      requests.push(request);
      return { success: true, value: { detect: async () => ({ success: true, value: [] }), close(): void {} } };
    },
  };
  const result = await openPhotoDetectors(
    { models: "models", backend: "invented", set: { detectors: [spec("horse")] } },
    { fake: engine }, PAGE, new AbortController().signal,
  );
  assert.ok(result.success);
  assert.deepEqual(result.value.open.map((entry) => entry.spec.id), ["horse"]);
  assert.equal(requests[0]!.backend, "invented");
  assert.deepEqual(requests[0]!.options, { gait: "trot" });
  assert.deepEqual(requests[0]!.files.pose!.map(({ name, bytes }) => [name, bytes.byteLength]),
    [["pose.bin", 8], ["classes.txt", 1]]);
});

test("a wrong digest is refused by its path before any engine starts", async () => {
  serve();
  let opened: number = 0;
  const result = await openPhotoDetectors(
    { models: "models", backend: "cpu", set: { detectors: [spec("horse"), spec("dog", true)] } },
    { fake: { async open() { ++opened; throw new Error("unexpected"); } } },
    PAGE, new AbortController().signal,
  );
  assert.ok(!result.success && result.reason === "model");
  assert.match(result.message, /horse\/1\/(pose\.bin|classes\.txt) differs from its pin/);
  assert.equal(opened, 0);
});

test("a failed engine names its detector and closes the ones before it", async () => {
  serve();
  let closed: number = 0;
  let turn: number = 0;
  const result = await openPhotoDetectors(
    { models: "models", backend: "cpu", set: { detectors: [spec("horse"), spec("dog")] } },
    {
      fake: {
        async open() {
          if (turn++ > 0) return { success: false, reason: "backend", message: "no device" };
          return { success: true, value: { detect: async () => ({ success: true, value: [] }), close(): void { ++closed; } } };
        },
      },
    },
    PAGE, new AbortController().signal,
  );
  assert.deepEqual(result, { success: false, reason: "backend", message: "dog: no device" });
  assert.equal(closed, 1);
});
