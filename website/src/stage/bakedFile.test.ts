import assert from "node:assert/strict";
import { test } from "vitest";

import { bakedFile } from "./bakedFile";

test("a browser reads the value that the build wrote, with its maps and buffers", async (): Promise<void> => {
  const value = {
    id: "walk",
    drawings: new Map([["walker", { type: "polygon" }]]),
    positions: new Float32Array([0, 1.5, -2]),
    end: null,
  };
  const bytes = await bakedFile.write(value);
  assert.deepEqual(await bakedFile.read(new Blob([new Uint8Array(bytes)])), value);
});
