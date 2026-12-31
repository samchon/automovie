import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMeshCriticalVertex,
  IAutoMovieRecoveryIndexedMesh,
} from "../contracts";

import { recoveryLevelSolids } from "../test/recovery/recoveryLevelSolids";
import { findRecoveryCriticalVertices } from "./findRecoveryCriticalVertices";

describe("findRecoveryCriticalVertices", (): void => {
  /** A closed tetrahedron with distinct heights 0, 1, 3 and 2 along +y. */
  const closed: IAutoMovieRecoveryIndexedMesh = {
    vertices: [[0, 0, 0], [3, 1, 0], [0, 3, 1], [1, 2, 3]],
    triangles: [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]],
    canon: Int32Array.of(0, 1, 2, 3),
  };
  /** An open quadrilateral sheet with distinct heights 0, 1, 4 and 3 along +y. */
  const sheet: IAutoMovieRecoveryIndexedMesh = {
    vertices: [[0, 0, 0], [4, 1, 0], [3, 4, 0], [-1, 3, 0]],
    triangles: [[0, 1, 2], [0, 2, 3]],
    canon: Int32Array.of(0, 1, 2, 3),
  };
  const summary = (events: IAutoMovieMeshCriticalVertex[]): [number, number, number, number, boolean][] =>
    events.map((event): [number, number, number, number, boolean] => [event.vertex, event.level, event.lower, event.upper, event.manifold]);

  test("finds one minimum and one maximum on a closed sphere-like surface", (): void => {
    // Morse count on a sphere: one minimum (no lower link) and one maximum (no upper link).
    assert.deepEqual(summary(findRecoveryCriticalVertices(closed)), [
      [0, 0, 0, 1, true],
      [2, 3, 1, 0, true],
    ]);
  });

  test("keeps an open sheet's regular boundary vertices out of its events", (): void => {
    // Vertices 1 and 3 sit on the boundary between a lower and an upper neighbour.
    assert.deepEqual(summary(findRecoveryCriticalVertices(sheet)).map(([vertex]) => vertex), [0, 2]);
  });

  test("reads supplied scalar heights in place of the axis projection", (): void => {
    // Reversing heights swaps the minimum and the maximum.
    const events = findRecoveryCriticalVertices(closed, [0, 1, 0], [0, -1, -3, -2]);
    assert.deepEqual(summary(events), [
      [2, -3, 0, 1, true],
      [0, 0, 1, 0, true],
    ]);
    assert.throws(() => findRecoveryCriticalVertices(closed, [0, 1, 0], [0, 1]), /must align with source vertices/u);
  });

  test("tells a mesh that is no surface only in the plane from one that is none beside it", (): void => {
    /** The planar flag of every vertex with neither a closed nor an open fan. */
    const irregular = ({ vertices, triangles }: recoveryLevelSolids.ISolid): boolean[] =>
      findRecoveryCriticalVertices({ vertices, triangles, canon: Int32Array.from(vertices.keys()) }, [0, 0, 1])
        .filter(({ manifold, border }): boolean => !manifold && !border)
        .map(({ planar }): boolean => planar);
    // Three faces meet in a level edge, and then in an edge that rises.
    assert.deepEqual(irregular(recoveryLevelSolids.flapped([40, 10, 10], [40, 30, 10], [60, 20, 25])), [true, true]);
    assert.deepEqual(irregular(recoveryLevelSolids.flapped([40, 10, 10], [40, 10, 30], [60, 10, 20])), [false, false]);
    // Two pyramids tip to tip: each ends in one point beside the plane.
    const foot = (z: number): [number, number, number][] => [[1, 0, z], [-1, 1, z], [-1, -1, z]];
    assert.deepEqual(
      irregular({
        vertices: [[0, 0, 0], ...foot(-1), ...foot(1)],
        triangles: [[0, 1, 2], [0, 2, 3], [0, 3, 1], [0, 5, 4], [0, 6, 5], [0, 4, 6]],
      }),
      [false],
    );
  });
});
