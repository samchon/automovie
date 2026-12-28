import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { PosedSkinnedMesh } from "./PosedSkinnedMesh";

describe("PosedSkinnedMesh part-skin invalidation", (): void => {
  test("preserves cached bounds on updateMatrixWorld when no part-skin joint moved, and invalidates when one moves", (): void => {
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    const count: number = geometry.getAttribute("position").count;
    const indices: Uint16Array = new Uint16Array(count * 4);
    const weights: Float32Array = new Float32Array(count * 4);
    for (let i: number = 0; i < count; ++i) {
      indices[4 * i] = 0;
      weights[4 * i] = 1;
    }
    geometry.setAttribute("skinIndex", new THREE.BufferAttribute(indices, 4));
    geometry.setAttribute("skinWeight", new THREE.BufferAttribute(weights, 4));

    const root: THREE.Group = new THREE.Group();
    const bone: THREE.Bone = new THREE.Bone();
    const mesh: PosedSkinnedMesh = new PosedSkinnedMesh(
      geometry,
      new THREE.MeshBasicMaterial(),
      "linear",
    );
    mesh.userData.automoviePartSkin = true;
    root.add(bone, mesh);
    root.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton([bone]));

    mesh.computeBoundingSphere();
    const firstSphere: THREE.Sphere | null = mesh.boundingSphere;
    assert.ok(firstSphere !== null);

    // Repeated world updates without moving the joint must keep the cached boundingSphere.
    for (let i: number = 0; i < 4; ++i) root.updateMatrixWorld(true);
    assert.equal(mesh.boundingSphere, firstSphere);

    // Moving the joint part invalidates cached bounds immediately.
    bone.position.set(2, 0, 0);
    root.updateMatrixWorld(true);
    assert.equal(mesh.boundingSphere, null);
    mesh.computeBoundingSphere();
    const movedSphere: THREE.Sphere | null = (mesh as { boundingSphere: THREE.Sphere | null }).boundingSphere;
    assert.ok(movedSphere !== null && Math.abs(movedSphere.center.x - 2) < 1e-5);

    geometry.dispose();
  });
});
