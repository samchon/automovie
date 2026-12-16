import assert from "node:assert/strict";
import { test } from "vitest";

import { hairCategories, hairTensor } from "./hairTensor";

test("still images pass RGB only, including where the photo itself is opaque", () => {
  const data = hairTensor(new Uint8ClampedArray([0, 255, 51, 255, 255, 0, 204, 179]));
  assert.equal(data.length, 8);
  for (const [i, value] of [0, 1, 0.2, 0, 1, 0, 0.8, 0].entries())
    assert.ok(Math.abs(data[i]! - value) <= 2 ** -24); // half a float32 ULP at 1
});

test("class one wins comparisons independently at each pixel and ties go to background", () => {
  assert.deepEqual([...hairCategories(new Float32Array([0, 1, 0, 0, 1, 0, -2, -1]))], [1, 0, 0, 1]);
  for (const invalid of [NaN, Infinity, -Infinity]) {
    assert.throws(() => hairCategories(new Float32Array([1, invalid])), /Non-finite/);
    assert.throws(() => hairCategories(new Float32Array([invalid, 1])), /Non-finite/);
  }
});
