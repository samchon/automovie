import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { seatedAnkleCrossBoundsGap } from "./seatedAnkleCrossBoundsGap";

describe("seatedAnkleCrossBoundsGap", () => {
  const box = (
    x: number,
    y: number,
    z: number,
    half: number = 0.5,
  ): IAutoMoviePhysicalShapeBounds.IResult => ({
    min: { x: x - half, y: y - half, z: z - half },
    max: { x: x + half, y: y + half, z: z + half },
  });

  test("reads zero for overlapping and touching bounds", () => {
    assert.equal(seatedAnkleCrossBoundsGap(box(0, 0, 0), box(0.5, 0.2, 0)), 0);
    assert.equal(seatedAnkleCrossBoundsGap(box(0, 0, 0), box(1, 0, 0)), 0);
  });

  test("reads the separation along one axis", () => {
    // Faces at x = 0.5 and x = 0.8.
    assert.ok(
      Math.abs(seatedAnkleCrossBoundsGap(box(0, 0, 0), box(1.3, 0, 0)) - 0.3) <
        1e-12,
    );
  });

  test("combines separations on several axes by Euclidean distance, symmetrically", () => {
    // Corner gaps 0.3 on x and 0.4 on y: a 3-4-5 triangle.
    const a = box(0, 0, 0);
    const b = box(1.3, -1.4, 0.2);
    assert.ok(Math.abs(seatedAnkleCrossBoundsGap(a, b) - 0.5) < 1e-12);
    assert.equal(seatedAnkleCrossBoundsGap(a, b), seatedAnkleCrossBoundsGap(b, a));
  });
});
