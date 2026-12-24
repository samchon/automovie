import type { IAutoMovieRecoverySourceLineage } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRecoveryTriangleSelection } from "./IRecoveryTriangleSelection";
import { selectRecoveryTriangles } from "./selectRecoveryTriangles";

describe("selectRecoveryTriangles", (): void => {
  const verticesMm: [number, number, number][] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const record: IAutoMovieRecoverySourceLineage = {
    coordinateMm: 0,
    contourIndex: 0,
    sourceTriangleIds: [0, 1],
    exactSourceTriangleIds: [1],
    publication: { success: false, type: "degenerate" },
  };

  test("leaves out triangles with a missing corner and keeps the source numbers", (): void => {
    const selection: IRecoveryTriangleSelection = selectRecoveryTriangles({
      verticesMm,
      triangles: [[0, 4, 1], [0, 1, 2], [0, 1, -1], [1, 2, 3], [0.5, 1, 2]],
    });
    assert.deepEqual(selection.triangles, [[0, 1, 2], [1, 2, 3]]);
    assert.deepEqual(
      selection.findings.map(({ path, value }) => [path, value]),
      [["$input.triangles[0][1]", 4], ["$input.triangles[2][2]", -1], ["$input.triangles[4][0]", 0.5]],
    );
    const restored: IAutoMovieRecoverySourceLineage = selection.restoreLineage(record);
    assert.deepEqual([restored.sourceTriangleIds, restored.exactSourceTriangleIds], [[1, 3], [3]]);
    assert.deepEqual(selection.locateLineage(restored), record);
    // A face that was left out has no place in the selection.
    assert.deepEqual(selection.locateLineage({ ...record, sourceTriangleIds: [0, 1] }).sourceTriangleIds, [-1, 0]);
  });

  test("changes nothing when every triangle is usable", (): void => {
    const triangles: [number, number, number][] = [[0, 1, 2], [1, 2, 3]];
    const selection: IRecoveryTriangleSelection = selectRecoveryTriangles({ verticesMm, triangles });
    assert.equal(selection.triangles, triangles);
    assert.deepEqual(selection.findings, []);
    assert.equal(selection.restoreLineage(record), record);
    assert.equal(selection.locateLineage(record), record);
  });
});
