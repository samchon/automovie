import { AutoMovieGeometryMeshFollow } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareGarmentRise } from "./prepareGarmentRise";

/** Five by five rows one unit apart around the origin, outward along `+Z`, with some of them raised. */
function field(heights: Readonly<Record<string, number>>): { positions: number[]; indices: number[]; normals: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let y: number = -2; y <= 2; ++y) for (let x: number = -2; x <= 2; ++x) positions.push(x, y, heights[`${x},${y}`] ?? 0);
  for (let j: number = 0; j < 4; ++j)
    for (let i: number = 0; i < 4; ++i) {
      const a: number = 5 * j + i;
      indices.push(a, a + 1, a + 6, a, a + 6, a + 5);
    }
  return { positions, indices, normals: positions.map((_, i) => i % 3 === 2 ? 3 : 0) };
}

/** A triangle one unit over the field. It reaches over face 20, whose first corner is the origin. */
const OVER: readonly number[] = [-1.5, -1.5, 1, 2.5, -1.5, 1, -1.5, 2.5, 1];
const UP: readonly number[] = [0, 0, 1];

describe("the point that rises between the places below a triangle", (): void => {
  test.each([[{ "-1,-1": 1.25 }, 0.25, [0.75, 0.125, 0.125]], [{ "1,0": 0.5, "-1,-1": 0.25 }, -0.5, [0, 0.625, 0.375]]] as const)(
    "is the one that stands farthest out, whichever way the triangle turns: %j", (heights, height, shares): void => {
      const { positions, indices, normals } = field(heights);
      const rise = prepareGarmentRise(AutoMovieGeometryMeshFollow.prepareSheet(indices, 25));
      const out = new Float64Array(7);
      assert.ok(Math.abs(rise(positions, normals, 20, OVER, UP, 1, out) - height) < 1e-12);
      assert.deepEqual([...out], [...shares, 0, 0, 1, 1 + height]);
      const turned = [...OVER.slice(0, 3), ...OVER.slice(6), ...OVER.slice(3, 6)];
      assert.ok(Math.abs(rise(positions, normals, 20, turned, UP, 1, out) - height) < 1e-12);
    },
  );

  test("leaves out what lies beside the triangle or higher over it than the reach", (): void => {
    const { positions, indices, normals } = field({ "2,2": 1.5, "-1,-1": 1.5 });
    const rise = prepareGarmentRise(AutoMovieGeometryMeshFollow.prepareSheet(indices, 25));
    assert.ok(Math.abs(rise(positions, normals, 20, OVER, UP, 0.25, new Float64Array(7)) + 1) < 1e-12);
  });

  test("counts a thicker face by what it stands out farther", (): void => {
    const { positions, indices, normals } = field({});
    const offsets = new Float64Array(32);
    offsets[20] = 0.125;
    const out = new Float64Array(7);
    assert.ok(Math.abs(prepareGarmentRise(AutoMovieGeometryMeshFollow.prepareSheet(indices, 25), offsets)(positions, normals, 20, OVER, UP, 1, out) + 0.875) < 1e-12);
    assert.ok(Math.abs(out[6]! - 0.125) < 1e-12);
  });

  test("finds nothing below a triangle without an area, between the points, or on a face that looks away", (): void => {
    const { positions, indices, normals } = field({});
    const rise = prepareGarmentRise(AutoMovieGeometryMeshFollow.prepareSheet(indices, 25));
    const out = new Float64Array(7);
    assert.equal(rise(positions, normals, 20, [0, 0, 1, 1, 0, 1, 2, 0, 1], UP, 1, out), -Infinity);
    assert.equal(rise(positions, normals, 20, [0.5, 0.25, 1, 0.75, 0.25, 1, 0.75, 0.5, 1], UP, 1, out), -Infinity);
    assert.equal(rise(positions, normals, 20, OVER, [0, 0, -1], 1, out), -Infinity);
  });
});
