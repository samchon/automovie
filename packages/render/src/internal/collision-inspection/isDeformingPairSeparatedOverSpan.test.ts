import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import { isDeformingPairSeparatedOverSpan } from "./isDeformingPairSeparatedOverSpan";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";
import { readCollisionTopology } from "./readCollisionTopology";

function deformingSurface(
  geometry: THREE.BufferGeometry,
  offset: THREE.Vector3,
  scale: THREE.Vector3 = new THREE.Vector3(1, 1, 1),
): ICollisionPartSurface {
  const topology = readCollisionTopology(geometry)!;
  return {
    read: prepareLazyCollisionSurface(
      { posedVertices: Number.MAX_SAFE_INTEGER },
      topology,
      (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
        target
          .fromBufferAttribute(topology.positions, vertex)
          .multiply(scale)
          .add(offset),
      0,
    ),
  };
}

describe("two deforming surfaces over a span", (): void => {
  test("surfaces that pass each other are proven apart, one that tunnels through is not", (): void => {
    const geoA = new THREE.IcosahedronGeometry(0.1, 1);
    const geoB = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    try {
      // Deforming (stretching + translating) mesh passes 0.05 m above box.
      assert.equal(
        isDeformingPairSeparatedOverSpan(
          deformingSurface(
            geoA,
            new THREE.Vector3(-1, 0.25, 0),
            new THREE.Vector3(1, 1, 1),
          ),
          deformingSurface(
            geoA,
            new THREE.Vector3(1, 0.25, 0),
            new THREE.Vector3(1.2, 0.9, 1.1),
          ),
          deformingSurface(geoB, new THREE.Vector3(0, 0, 0)),
          deformingSurface(geoB, new THREE.Vector3(0, 0, 0)),
          0,
        ),
        true,
      );

      // Deforming mesh tunnels straight through stationary box mid-span.
      assert.equal(
        isDeformingPairSeparatedOverSpan(
          deformingSurface(
            geoA,
            new THREE.Vector3(-1, 0, 0),
            new THREE.Vector3(1, 1, 1),
          ),
          deformingSurface(
            geoA,
            new THREE.Vector3(1, 0, 0),
            new THREE.Vector3(1.2, 0.8, 1),
          ),
          deformingSurface(geoB, new THREE.Vector3(0, 0, 0)),
          deformingSurface(geoB, new THREE.Vector3(0, 0, 0)),
          0,
        ),
        false,
      );
    } finally {
      geoA.dispose();
      geoB.dispose();
    }
  });
});
