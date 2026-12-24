import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { ICollisionTopology } from "./ICollisionTopology";
import { isLocalRigidSurfaceOutside } from "./isLocalRigidSurfaceOutside";

/** Triangles of points, three to a component, or of a box. */
function topologyOf(geometry: THREE.BufferGeometry, triangles: Uint32Array): ICollisionTopology {
  geometry.computeBoundingBox();
  return {
    positions: geometry.getAttribute("position") as THREE.BufferAttribute,
    triangles, bounds: geometry.boundingBox!, closed: true,
  };
}

/** One small triangle at each place, as the strands of hair are components of one surface. */
function strands(places: readonly THREE.Vector3[]): ICollisionTopology {
  const points: number[] = places.flatMap(({ x, y, z }) => [x, y, z, x + 1e-3, y, z, x, y + 1e-3, z]);
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  return topologyOf(geometry, Uint32Array.from({ length: 3 * places.length }, (_: unknown, i: number): number => i));
}

describe("isLocalRigidSurfaceOutside", (): void => {
  const box: THREE.BufferGeometry = new THREE.BoxGeometry(2, 1, 1);
  const holder: ICollisionTopology = topologyOf(box, Uint32Array.from(box.index!.array));
  const holderWorld: THREE.Matrix4 = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(5, 0, 0);
  const moverWorld: THREE.Matrix4 = new THREE.Matrix4().makeRotationZ(0.7).setPosition(1, 2, 3);
  const toMover: THREE.Matrix4 = moverWorld.clone().invert();
  const at = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z).applyMatrix4(toMover);

  // The turned box spans 4.5 to 5.5 along X and -1 to 1 along Z.
  const around: THREE.Vector3[] = [at(4.3, 0.1, 0.1), at(5, 0.7, 0.2), at(5, 0.1, 1.2), at(5.8, -0.1, -0.9)];

  test("clears components that lie around the holder", (): void => {
    assert.equal(isLocalRigidSurfaceOutside(strands(around), moverWorld, holder, holderWorld), true);
  });

  test("finds the one component inside, wherever it stands in the list", (): void => {
    for (let i: number = 0; i <= around.length; ++i) {
      const places: THREE.Vector3[] = [...around.slice(0, i), at(5.1, 0.12, 0.83), ...around.slice(i)];
      assert.equal(isLocalRigidSurfaceOutside(strands(places), moverWorld, holder, holderWorld), false);
    }
  });
});
