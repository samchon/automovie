import { AutoMovieEngineGeometry } from "@automovie/engine";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IInspectionSurface } from "./IInspectionSurface";
import { isInspectionTriangleDrawn } from "./isInspectionTriangleDrawn";

// One triangle in z = 0, wound counter-clockwise seen from +z: its normal is +z.
const POSITIONS: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
const TOWARD_MINUS_Z: readonly number[] = [0, 0, -1];
const TOWARD_PLUS_Z: readonly number[] = [0, 0, 1];

function surface(side: THREE.Side, mirrored: boolean = false): IInspectionSurface {
  return {
    object: new THREE.Mesh(),
    path: "tri",
    node: "tri",
    positions: POSITIONS,
    vertices: [0, 1, 2],
    materials: [new THREE.MeshBasicMaterial({ side })],
    mirrored,
    caster: AutoMovieEngineGeometry.createMeshRayCaster({
      positions: POSITIONS,
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
    }),
  };
}

describe("isInspectionTriangleDrawn", (): void => {
  test("draws a front-side triangle only for a ray that meets its front", (): void => {
    assert.equal(isInspectionTriangleDrawn(surface(THREE.FrontSide), 0, TOWARD_MINUS_Z), true);
    assert.equal(isInspectionTriangleDrawn(surface(THREE.FrontSide), 0, TOWARD_PLUS_Z), false);
  });

  test("draws a back-side triangle only for a ray that meets its back", (): void => {
    assert.equal(isInspectionTriangleDrawn(surface(THREE.BackSide), 0, TOWARD_MINUS_Z), false);
    assert.equal(isInspectionTriangleDrawn(surface(THREE.BackSide), 0, TOWARD_PLUS_Z), true);
  });

  test("swaps front and back under a mirroring world matrix", (): void => {
    assert.equal(isInspectionTriangleDrawn(surface(THREE.FrontSide, true), 0, TOWARD_MINUS_Z), false);
    assert.equal(isInspectionTriangleDrawn(surface(THREE.FrontSide, true), 0, TOWARD_PLUS_Z), true);
    assert.equal(isInspectionTriangleDrawn(surface(THREE.BackSide, true), 0, TOWARD_MINUS_Z), true);
  });

  test("draws a double-sided triangle from either side, mirrored or not", (): void => {
    for (const mirrored of [false, true])
      for (const direction of [TOWARD_MINUS_Z, TOWARD_PLUS_Z])
        assert.equal(isInspectionTriangleDrawn(surface(THREE.DoubleSide, mirrored), 0, direction), true);
  });

  test("reads the material and corners of the triangle asked for", (): void => {
    const two: IInspectionSurface = {
      ...surface(THREE.FrontSide),
      // The second triangle repeats the first with reversed winding and a back-side material.
      positions: [...POSITIONS, 0, 0, 0, 0, 1, 0, 1, 0, 0],
      materials: [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial({ side: THREE.BackSide })],
    };
    // Reversed winding faces -z, so a ray toward -z meets its back, which the back-side material draws.
    assert.equal(isInspectionTriangleDrawn(two, 1, TOWARD_MINUS_Z), true);
    assert.equal(isInspectionTriangleDrawn(two, 1, TOWARD_PLUS_Z), false);
  });
});
