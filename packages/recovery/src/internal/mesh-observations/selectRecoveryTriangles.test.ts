import type { IAutoMovieRecoverySourceLineage } from "../contracts";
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

  test("delays identity prefix construction and vertex-length reads until the first bad face", (): void => {
    for (const count of [8, 16]) {
      let vertexReads: number = 0;
      let lengthReads: number = 0;
      const trackedVertices = new Proxy(verticesMm, {
        get(target, prop, receiver): unknown {
          if (prop === "length") ++lengthReads;
          else if (typeof prop === "string" && /^\d+$/u.test(prop)) ++vertexReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const valid: [number, number, number][] = Array.from({ length: count }, () => [0, 1, 2]);
      const clean = selectRecoveryTriangles({ verticesMm: trackedVertices, triangles: valid });
      assert.equal(clean.triangles, valid);
      assert.equal(clean.findings.length, 0);
      assert.equal(vertexReads, 3 * count);
      assert.equal(lengthReads, 0);

      // Positive control: a single invalid triangle near the end reads length and backfills the exact prefix.
      const withFault: [number, number, number][] = [...valid, [0, 99, 2], [1, 2, 3]];
      const filtered = selectRecoveryTriangles({ verticesMm: trackedVertices, triangles: withFault });
      assert.equal(filtered.findings.length, 1);
      assert.equal(filtered.findings[0]!.path, `$input.triangles[${count}][1]`);
      assert.equal(filtered.triangles.length, count + 1);
      assert.equal(lengthReads, 1);
      assert.deepEqual(
        filtered.restoreLineage({ ...record, sourceTriangleIds: [0, count] }).sourceTriangleIds,
        [0, count + 1],
      );
    }
  });
});
