import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPosedSurface } from "./IPosedSurface";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { readCrossingCollisionTriangles } from "./readCrossingCollisionTriangles";

// Three unit triangles in z = 0, at x = 0, 10 and 20.
function strip(extra: Partial<IPosedSurface> = {}): IPosedSurface {
  const values: THREE.Vector3[] = [0, 10, 20].flatMap((x: number): THREE.Vector3[] => [
    new THREE.Vector3(x, 0, 0),
    new THREE.Vector3(x + 1, 0, 0),
    new THREE.Vector3(x, 1, 0),
  ]);
  return {
    values,
    triangles: Uint32Array.of(0, 1, 2, 3, 4, 5, 6, 7, 8),
    drawn: Uint32Array.of(0, 1, 2),
    error: 0,
    closed: false,
    bounds: new THREE.Box3().setFromPoints(values),
    ...extra,
  };
}

function ordinals(entries: readonly IAutoMovieSpatialQueryEntry[]): number[] {
  return entries.map((entry: IAutoMovieSpatialQueryEntry): number => entry.ordinal);
}

describe("readCrossingCollisionTriangles", (): void => {
  test("returns the triangles whose boxes overlap the segment's box, in submitted order", (): void => {
    const surface: IPosedSurface = strip();
    assert.deepEqual(ordinals(readCrossingCollisionTriangles(surface, new THREE.Vector3(0.5, 0.5, -1), new THREE.Vector3(0.5, 0.5, 1), 0)), [0]);
    assert.deepEqual(ordinals(readCrossingCollisionTriangles(surface, new THREE.Vector3(21, 0.5, 0), new THREE.Vector3(-1, 0.5, 0), 0)), [0, 1, 2]);
  });

  test("widens the segment box by the padding on every side", (): void => {
    const surface: IPosedSurface = strip();
    const start: THREE.Vector3 = new THREE.Vector3(5, 0.5, 0);
    const end: THREE.Vector3 = new THREE.Vector3(5, 0.5, 2);
    assert.deepEqual(ordinals(readCrossingCollisionTriangles(surface, start, end, 3.9)), []);
    assert.deepEqual(ordinals(readCrossingCollisionTriangles(surface, start, end, 4)), [0]);
    assert.deepEqual(ordinals(readCrossingCollisionTriangles(surface, start, end, 5)), [0, 1]);
  });

  test("queries the surface's own lazily kept hierarchy when it has one", (): void => {
    let reads: number = 0;
    const kept: ITriangleHierarchy = buildTriangleHierarchy(strip());
    const surface: IPosedSurface = strip({
      [POSED_TRIANGLES]: (): ITriangleHierarchy => {
        reads++;
        return kept;
      },
    });
    assert.deepEqual(ordinals(readCrossingCollisionTriangles(surface, new THREE.Vector3(10.5, 0.5, 0), new THREE.Vector3(10.5, 0.5, 0), 0)), [1]);
    assert.equal(reads, 1);
  });
});
