import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import { isDeformingPairSeparatedOverSpan } from "./isDeformingPairSeparatedOverSpan";
import { prepareLazyCollisionSurface } from "./prepareLazyCollisionSurface";
import { readCollisionTopology } from "./readCollisionTopology";
import { tightInclusionEdgeEdgeCcd } from "./tightInclusionEdgeEdgeCcd";
import { tightInclusionVertexFaceCcd } from "./tightInclusionVertexFaceCcd";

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

describe("Tight-Inclusion CCD (Wang et al. SIGGRAPH 2021)", (): void => {
  test("vertexFaceCCD detects mid-span piercing and clears separated trajectories", (): void => {
    const f0 = new THREE.Vector3(0, 0, 0);
    const f1 = new THREE.Vector3(1, 0, 0);
    const f2 = new THREE.Vector3(0, 1, 0);

    // Vertex tunnels through the triangle center at t = 0.5.
    assert.equal(
      tightInclusionVertexFaceCcd(
        new THREE.Vector3(0.25, 0.25, -1),
        f0,
        f1,
        f2,
        new THREE.Vector3(0.25, 0.25, 1),
        f0,
        f1,
        f2,
        0,
      ),
      true,
    );

    // Vertex flies strictly parallel 0.05 m above the triangle.
    assert.equal(
      tightInclusionVertexFaceCcd(
        new THREE.Vector3(-1, 0.25, 0.05),
        f0,
        f1,
        f2,
        new THREE.Vector3(2, 0.25, 0.05),
        f0,
        f1,
        f2,
        0.01,
      ),
      false,
    );

    // Same trajectory with minimum separation larger than 0.05 m reports impact.
    assert.equal(
      tightInclusionVertexFaceCcd(
        new THREE.Vector3(-1, 0.25, 0.05),
        f0,
        f1,
        f2,
        new THREE.Vector3(2, 0.25, 0.05),
        f0,
        f1,
        f2,
        0.08,
      ),
      true,
    );
  });

  test("edgeEdgeCCD detects skew edge crossing and clears separated edges", (): void => {
    // Two orthogonal edges pass through each other at t = 0.5.
    assert.equal(
      tightInclusionEdgeEdgeCcd(
        new THREE.Vector3(-1, 0, -0.5),
        new THREE.Vector3(1, 0, -0.5),
        new THREE.Vector3(0, -1, 0),
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(-1, 0, 0.5),
        new THREE.Vector3(1, 0, 0.5),
        new THREE.Vector3(0, -1, 0),
        new THREE.Vector3(0, 1, 0),
        0,
      ),
      true,
    );

    // Parallel non-crossing edges stay 0.1 m apart along Y.
    assert.equal(
      tightInclusionEdgeEdgeCcd(
        new THREE.Vector3(-1, 0.1, -1),
        new THREE.Vector3(1, 0.1, -1),
        new THREE.Vector3(-1, 0, 0),
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(-1, 0.1, 1),
        new THREE.Vector3(1, 0.1, 1),
        new THREE.Vector3(-1, 0, 0),
        new THREE.Vector3(1, 0, 0),
        0.02,
      ),
      false,
    );
  });

  test("isDeformingPairSeparatedOverSpan prunes separated deforming meshes and catches tunneling", (): void => {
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
