import assert from "node:assert/strict";
import { test } from "vitest";

import { readDepthExtent } from "./readDepthExtent";

test("readDepthExtent spans the covered pixels and leaves the background out", (): void => {
  const pixel = (inverse: number): number[] => [inverse, inverse, inverse, 1];
  assert.deepEqual(
    readDepthExtent(new Float32Array([0, 0.5, 0.25, 0, 4].flatMap(pixel))),
    { near: 0.25, far: 4 },
  );
  assert.equal(readDepthExtent(new Float32Array(pixel(0))), null);
});
