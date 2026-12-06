import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IDrawnEdges } from "./IDrawnEdges";
import type { IPosedSurface } from "./IPosedSurface";
import { POSED_EDGES } from "./POSED_EDGES";
import { readDrawnCollisionEdges } from "./readDrawnCollisionEdges";

function surface(extra: Partial<IPosedSurface> = {}): IPosedSurface {
  return {
    values: [],
    triangles: Uint32Array.of(0, 1, 2),
    drawn: Uint32Array.of(0),
    error: 0,
    closed: false,
    bounds: new THREE.Box3(),
    ...extra,
  };
}

describe("readDrawnCollisionEdges", (): void => {
  test("builds the edges from the posed triangles when the surface keeps none", (): void => {
    assert.deepEqual(readDrawnCollisionEdges(surface()), [
      [0, 1],
      [1, 2],
      [2, 0],
    ]);
  });

  test("reads the surface's own lazily kept edges instead of rebuilding them", (): void => {
    const kept: IDrawnEdges = [[7, 9]];
    let reads: number = 0;
    const read: IDrawnEdges = readDrawnCollisionEdges(
      surface({
        [POSED_EDGES]: (): IDrawnEdges => {
          reads++;
          return kept;
        },
      }),
    );
    assert.equal(read, kept);
    assert.equal(reads, 1);
  });
});
