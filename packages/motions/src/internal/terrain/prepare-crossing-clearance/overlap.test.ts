import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { overlap } from "./overlap";

function box(
  x: number,
  y: number,
  z: number,
  size: number = 1,
): IAutoMoviePhysicalShapeBounds.IResult {
  return { min: { x, y, z }, max: { x: x + size, y: y + size, z: z + size } };
}

test("overlaps boxes sharing volume, a face or an edge", () => {
  assert.equal(overlap(box(0, 0, 0), box(0.5, 0.5, 0.5)), true);
  assert.equal(overlap(box(0, 0, 0), box(1, 0, 0)), true);
  assert.equal(overlap(box(0, 0, 0), box(1, 1, 0)), true);
  assert.equal(overlap(box(0, 0, 0, 3), box(1, 1, 1)), true);
});

test("separates boxes apart along any one axis", () => {
  for (const other of [box(1.01, 0, 0), box(0, -1.01, 0), box(0, 0, 2), box(-2, -2, -2)]) {
    assert.equal(overlap(box(0, 0, 0), other), false);
    assert.equal(overlap(other, box(0, 0, 0)), false);
  }
});
