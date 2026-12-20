import { AutoMovieGeometryMeshRayQueryOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMeshRayHit } from "@automovie/interface";
import * as THREE from "three";

import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import type { IInspectionFrameRay } from "../diagnostic-overlays/IInspectionFrameRay";
import { drawnHit } from "./drawnHit";

// Triangle 0 at z = 0.5 faces down, away from a downward ray; triangle 1 at z = 0 faces up.
const positions: number[] = [0, 0, 0.5, 0, 1, 0.5, 1, 0, 0.5, 0, 0, 0, 1, 0, 0, 0, 1, 0];

function surface(side: THREE.Side): IInspectionSurface {
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ side });
  return {
    object: new THREE.Mesh(),
    path: "floor",
    node: "floor",
    ranges: [{ start: 0, end: 6, material }],
    positions,
    vertices: [0, 1, 2, 3, 4, 5],
    materials: [material, material],
    mirrored: false,
    caster: AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster({
      positions,
      indices: [0, 1, 2, 3, 4, 5],
      normals: null,
      uvs: null,
      skin: null,
    }),
  };
}

const ray: IInspectionFrameRay = {
  origin: [0.2, 0.2, 1],
  direction: [0, 0, -1],
  travel: 2,
  depth: (point: THREE.Vector3): number => 1 - point.z,
  along: 1,
  originDepth: 0,
};

test("passes a culled nearer triangle and returns the drawn one behind it", () => {
  const pane: IInspectionSurface = surface(THREE.FrontSide);
  let visits: number = 0;
  const counted: IInspectionSurface = {
    ...pane,
    caster: {
      ...pane.caster,
      nearestHit(...args: Parameters<typeof pane.caster.nearestHit>): IAutoMovieMeshRayHit | null {
        ++visits;
        return pane.caster.nearestHit(...args);
      },
    },
  };
  const hit: IAutoMovieMeshRayHit | null = drawnHit(counted, ray, 2);
  assert.equal(hit?.triangle, 1);
  assert.equal(hit?.distance, 1);
  assert.equal(visits, 1);
});

test("returns the nearest triangle when both sides draw, and nothing out of reach", () => {
  assert.equal(drawnHit(surface(THREE.DoubleSide), ray, 2)?.triangle, 0);
  assert.equal(drawnHit(surface(THREE.FrontSide), ray, 0.75), null);
});
