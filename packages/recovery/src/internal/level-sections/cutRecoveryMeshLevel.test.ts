import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { recoveryLevelSolids } from "../test/recovery/recoveryLevelSolids";
import { cutRecoveryMeshLevel } from "./cutRecoveryMeshLevel";
import type { IRecoveryLevelContour } from "./IRecoveryLevelContour";

describe("cutRecoveryMeshLevel", (): void => {
  const cube: recoveryLevelSolids.ISolid = recoveryLevelSolids.grid([0, 4], [0, 4], [0, 4], () => true);
  function cut(solid: recoveryLevelSolids.ISolid, level: number, side: "below" | "above"): IRecoveryLevelContour[] {
    return cutRecoveryMeshLevel(
      { vertices: solid.vertices, triangles: solid.triangles, canon: Int32Array.from(solid.vertices.keys()) },
      solid.vertices.map((p): number => p[2]),
      solid.triangles.keys(),
      level,
      side,
    );
  }
  const area = (contour: IRecoveryLevelContour): number =>
    contour.points.reduce((sum: number, { p }, i: number): number => {
      const q = contour.points[(i + 1) % contour.points.length]!.p;
      return sum + (p[0] * q[1] - q[0] * p[1]) / 2;
    }, 0);

  test("reaches a flat top from below through its corners, and finds nothing above it", (): void => {
    const [top, ...others] = cut(cube, 4, "below");
    assert.equal(others.length, 0);
    assert.equal(top!.closed, true);
    assert.equal(area(top!), 16);
    assert.ok(top!.points.every(({ a, b, t }): boolean => a === b && t === 0));
    assert.deepEqual(cut(cube, 4, "above"), []);
  });

  test("gives the same curve from both sides where nothing changes", (): void => {
    const [below] = cut(cube, 1, "below"),
      [above] = cut(cube, 1, "above");
    assert.deepEqual(below!.nodes, above!.nodes);
    assert.deepEqual(below!.points, above!.points);
    assert.equal(area(below!), 16);
  });

  test("runs with the material on its left around a hole", (): void => {
    const tube: recoveryLevelSolids.ISolid = recoveryLevelSolids.grid([0, 1, 3, 4], [0, 1, 3, 4], [0, 4], (i, j) => i !== 1 || j !== 1);
    assert.deepEqual(cut(tube, 2, "below").map(area).sort((a, b) => a - b), [-4, 16]);
  });

  test("leaves a curve open at the border of an open mesh", (): void => {
    const [open, ...others] = cut({ vertices: [[0, 0, 0], [4, 0, 0], [0, 0, 4]], triangles: [[0, 1, 2]] }, 1, "below");
    assert.equal(others.length, 0);
    assert.equal(open!.closed, false);
    assert.deepEqual(open!.points.map(({ p }) => p).sort((a, b) => a[0] - b[0]), [[0, 0, 1], [3, 0, 1]]);
    assert.deepEqual([...open!.faces], [0]);
    const ends = [open!.points[0]!, open!.points[1]!];
    assert.deepEqual(open!.rims, ends.map(({ a, b }): number[] => [a, b]));
  });

  test("tells two ends in one corner of a hole apart by the border they cross", (): void => {
    const solid: recoveryLevelSolids.ISolid = recoveryLevelSolids.pierced("above");
    const [open, ...others] = cut(solid, 30, "below");
    assert.equal(others.length, 0);
    assert.equal(open!.closed, false);
    const corner: number = open!.points[0]!.a;
    assert.deepEqual(solid.vertices[corner], [40, 30, 30]);
    assert.equal(open!.points.at(-1)!.a, corner);
    const feet = open!.rims!.map((rim) => solid.vertices[rim.find((vertex): boolean => vertex !== corner)!]!);
    assert.ok(open!.rims!.every((rim): boolean => rim.includes(corner)));
    assert.deepEqual(feet.sort((a, b) => a[1] - b[1]), [[40, 10, 10], [40, 30, 10]]);
  });
});
