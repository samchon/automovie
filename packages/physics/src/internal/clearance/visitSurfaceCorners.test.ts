import assert from "node:assert/strict";
import { test } from "vitest";

import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { buildSurfaceTree } from "./buildSurfaceTree";
import { visitSurfaceCorners } from "./visitSurfaceCorners";

/** Eight times eight squares of one metre on the level, two triangles each. */
const FLOOR: Float64Array = Float64Array.from(
  Array.from({ length: 64 }, (_, square) => [square % 8, square >> 3]).flatMap(
    ([x = 0, z = 0]) => [
      x, 0, z, x, 0, z + 1, x + 1, 0, z,
      x + 1, 0, z, x, 0, z + 1, x + 1, 0, z + 1,
    ],
  ),
);

test("a ball leaves out only corners that lie farther than its radius", (): void => {
  const tree: Float64Array = buildSurfaceTree(FLOOR);
  const corners: Float64Array = tree.subarray(
    SURFACE_TREE_HEADER + 8 * tree[0]!,
  );
  for (const [x, y, z, radius] of [
    [4, 0, 4, 1.5],
    [0, 1, 0, 1.2],
    [4, 3, 4, 2],
    [4, 0, 4, 100],
  ] as const) {
    const found: number[] = [];
    visitSurfaceCorners(tree, Float64Array.of(x, y, z), radius, (at) =>
      found.push(at),
    );
    const wanted: readonly number[] = Array.from(
      { length: corners.length / 3 },
      (_, corner) => 3 * corner,
    ).filter(
      (at) =>
        Math.hypot(
          corners[at]! - x,
          corners[at + 1]! - y,
          corners[at + 2]! - z,
        ) <= radius,
    );
    assert.ok(wanted.every((at) => found.includes(at)));
    assert.deepEqual(found, [...found].sort((a, b) => a - b));
    assert.equal(found.length === corners.length / 3, radius === 100);
  }
});
