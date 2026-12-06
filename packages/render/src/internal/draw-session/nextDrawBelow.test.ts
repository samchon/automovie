import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nextDrawBelow } from "./nextDrawBelow";
import { pointOf } from "./pointOf";

test("steps a positive second to the next double below it", () => {
  // The double just below one is one minus half an epsilon.
  assert.equal(nextDrawBelow(1), 1 - Number.EPSILON / 2);
  assert.equal(nextDrawBelow(2), 2 - Number.EPSILON);
  assert.ok(nextDrawBelow(0.75) < 0.75);
});

test("keeps zero and negative seconds, and caps infinity at the largest double", () => {
  assert.equal(nextDrawBelow(0), 0);
  assert.equal(nextDrawBelow(-3), -3);
  assert.equal(nextDrawBelow(Infinity), Number.MAX_VALUE);
});

test("copies a point into a fresh plain vector", () => {
  const source: { x: number; y: number; z: number; w: number } = { x: 1, y: 2, z: 3, w: 4 };
  const copy: IAutoMovieVector3 = pointOf(source);
  assert.deepEqual(copy, { x: 1, y: 2, z: 3 });
  assert.notEqual(copy, source);
});
