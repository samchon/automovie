import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { queryEntry } from "./queryEntry";

function all(hierarchy: ITriangleHierarchy): readonly IAutoMovieSpatialQueryEntry[] {
  return AutoMovieEngineGeometry.collectSpatialQueryCandidates(
    hierarchy,
    queryEntry(0, [-Infinity, -Infinity, -Infinity], [Infinity, Infinity, Infinity]),
    Infinity,
    "overlap",
  );
}

describe("buildTriangleHierarchy", (): void => {
  test("enters each triangle by its ordinal with the box of its three corners", (): void => {
    const values: THREE.Vector3[] = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(2, 1, 0),
      new THREE.Vector3(1, 3, -1),
      new THREE.Vector3(5, 5, 5),
    ];
    const entries: readonly IAutoMovieSpatialQueryEntry[] = all(
      buildTriangleHierarchy({ values, triangles: Uint32Array.of(0, 1, 2, 3, 1, 0) }),
    );
    assert.deepEqual(
      [...entries].sort((a, b) => a.ordinal - b.ordinal).map(({ ordinal, low, high, centre }) => ({ ordinal, low, high, centre })),
      [
        { ordinal: 0, low: [0, 0, -1], high: [2, 3, 0], centre: [1, 1.5, -0.5] },
        { ordinal: 1, low: [0, 0, 0], high: [5, 5, 5], centre: [2.5, 2.5, 2.5] },
      ],
    );
  });

  test("builds an empty hierarchy for no triangles", (): void => {
    assert.deepEqual(all(buildTriangleHierarchy({ values: [], triangles: new Uint32Array(0) })), []);
  });
});
