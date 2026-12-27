import type { IAutoMovieEnvironmentGroundGeometry, IAutoMovieEnvironmentPlanPoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { buildGroundTree } from "./buildGroundTree";

/** The triangles of a tree, each as its three corners. */
function trianglesOf(tree: Float64Array): readonly (readonly (readonly number[])[])[] {
  const from: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  return Array.from({ length: (tree.length - from) / 9 }, (_, triangle) =>
    [0, 3, 6].map((corner) => [...tree.subarray(from + 9 * triangle + corner, from + 9 * triangle + corner + 3)]));
}

/** Hilly ground of `cells` by `cells` metres. */
function ground(cells: number, boundary: readonly IAutoMovieEnvironmentPlanPoint[], depth?: number): IAutoMovieEnvironmentGroundGeometry {
  const lines: number = cells + 1;
  return {
    kind: "ground", spaceId: "field", surfaceId: "field", key: "field", boundary, holes: [],
    rule: {
      kind: "heightfield", originX: 0, originZ: 0, spacingX: 1, spacingZ: 1, columns: lines, rows: lines,
      samples: Array.from({ length: lines * lines }, (_, at) => ((at * 7) % 5) / 10),
    },
    ...(depth === undefined ? {} : { depth }),
  };
}

test("a wall falls from each side of the rim and from none between two triangles", (): void => {
  for (const cells of [1, 4, 6]) {
    const [near, far]: readonly [number, number] = [0, cells];
    // One edge of the boundary has a corner in its middle, so a side of the face may go on behind it.
    const boundary: readonly IAutoMovieEnvironmentPlanPoint[] =
      [{ x: near, z: near }, { x: far / 2, z: near }, { x: far, z: near }, { x: far, z: far }, { x: near, z: far }];
    const built = buildGroundTree(ground(cells, boundary));
    assert.ok(built?.isWhole);
    const all = trianglesOf(built.tree);
    const area = ([a, b, c]: readonly (readonly number[])[]): number =>
      ((b![0]! - a![0]!) * (c![2]! - a![2]!) - (b![2]! - a![2]!) * (c![0]! - a![0]!)) / 2;
    const walls = all.filter((one) => area(one) === 0);
    const face = all.filter((one) => area(one) !== 0);
    assert.ok(Math.abs(face.reduce((sum, one) => sum + Math.abs(area(one)), 0) - cells * cells) < 1e-9);
    // Every wall stands on one line of the rim, and together the walls go once round it.
    let round: number = 0;
    for (const corners of walls) {
      assert.ok([0, 2].some((axis) => [near, far].some((edge) => corners.every((one) => Math.abs(one[axis]! - edge) < 1e-9))));
      const [xs, zs] = [0, 2].map((axis) => corners.map((one) => one[axis]!));
      round += Math.max(...xs!) - Math.min(...xs!) + Math.max(...zs!) - Math.min(...zs!);
    }
    // Two triangles for each wall.
    assert.ok(Math.abs(round / 2 - 4 * cells) < 1e-9, `${round / 2} of ${4 * cells}`);
  }
});
