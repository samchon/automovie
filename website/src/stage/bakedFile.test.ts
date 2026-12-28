import assert from "node:assert/strict";
import { test } from "vitest";

import { bakedFile } from "./bakedFile";

test("a browser reads the value that the build wrote, with its maps and buffers", async (): Promise<void> => {
  const value = {
    id: "walk",
    drawings: new Map([["walker", { model: { id: "walker" } }]]),
    positions: new Float32Array([0, 1.5, -2]),
    end: null,
  };
  const bytes = await bakedFile.write(value);
  assert.deepEqual(await bakedFile.read(new Blob([new Uint8Array(bytes)])), value);
});

test("an abandoned motion does not return a decoded view", async () => {
  const bytes = await bakedFile.write({ id: "move" });
  const controller = new AbortController();
  const reading = bakedFile.read(new Blob([new Uint8Array(bytes)]), controller.signal);
  controller.abort();
  await assert.rejects(reading, { name: "AbortError" });
});
