import { AutoMovieGeometryMeshRayQueryOperations } from "@automovie/geometry";
import type { IAutoMovieDetailedMeshRayHit } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IInspectionSurface } from "./IInspectionSurface";
import { inspectionRayOptions } from "./inspectionRayOptions";

// One triangle in z = 0, wound counter-clockwise seen from +z: its normal is +z.
const POSITIONS: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
const TOWARD_MINUS_Z: readonly number[] = [0, 0, -1];
const TOWARD_PLUS_Z: readonly number[] = [0, 0, 1];

function surface(side: THREE.Side, mirrored: boolean = false): IInspectionSurface {
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ side });
  return {
    object: new THREE.Mesh(),
    path: "tri",
    node: "tri",
    ranges: [{ start: 0, end: 3, material }],
    positions: POSITIONS,
    vertices: [0, 1, 2],
    materials: [material],
    mirrored,
    caster: AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster({
      positions: POSITIONS,
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
    }),
  };
}

function drawn(part: IInspectionSurface, triangle: number, direction: readonly number[]): boolean {
  return part.caster.allHits(
    [0.2, 0.2, -direction[2]!], direction, 2, 0,
    inspectionRayOptions(part.materials, part.mirrored),
  ).some((hit: IAutoMovieDetailedMeshRayHit): boolean => hit.triangle === triangle);
}

describe("inspectionRayOptions", (): void => {
  test("draws a front-side triangle only for a ray that meets its front", (): void => {
    assert.equal(drawn(surface(THREE.FrontSide), 0, TOWARD_MINUS_Z), true);
    assert.equal(drawn(surface(THREE.FrontSide), 0, TOWARD_PLUS_Z), false);
  });

  test("draws a back-side triangle only for a ray that meets its back", (): void => {
    assert.equal(drawn(surface(THREE.BackSide), 0, TOWARD_MINUS_Z), false);
    assert.equal(drawn(surface(THREE.BackSide), 0, TOWARD_PLUS_Z), true);
  });

  test("swaps front and back under a mirroring world matrix", (): void => {
    assert.equal(drawn(surface(THREE.FrontSide, true), 0, TOWARD_MINUS_Z), false);
    assert.equal(drawn(surface(THREE.FrontSide, true), 0, TOWARD_PLUS_Z), true);
    assert.equal(drawn(surface(THREE.BackSide, true), 0, TOWARD_MINUS_Z), true);
  });

  test("draws a double-sided triangle from either side, mirrored or not", (): void => {
    for (const mirrored of [false, true])
      for (const direction of [TOWARD_MINUS_Z, TOWARD_PLUS_Z])
        assert.equal(drawn(surface(THREE.DoubleSide, mirrored), 0, direction), true);
  });

  test("reads the material and corners of the triangle asked for", (): void => {
    const positions: number[] = [...POSITIONS, 0, 0, 0, 0, 1, 0, 1, 0, 0];
    const two: IInspectionSurface = {
      ...surface(THREE.FrontSide),
      // The second triangle repeats the first with reversed winding and a back-side material.
      positions,
      caster: AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster({ positions, indices: null, normals: null, uvs: null, skin: null }),
      materials: [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial({ side: THREE.BackSide })],
    };
    // Reversed winding faces -z, so a ray toward -z meets its back, which the back-side material draws.
    assert.equal(drawn(two, 1, TOWARD_MINUS_Z), true);
    assert.equal(drawn(two, 1, TOWARD_PLUS_Z), false);
  });
});
