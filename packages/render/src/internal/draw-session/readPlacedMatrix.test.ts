import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { readPlacedMatrix } from "./readPlacedMatrix";

test("reads the settled world matrix of an object under the scene", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const group: THREE.Group = new THREE.Group();
  const leaf: THREE.Object3D = new THREE.Object3D();
  group.position.set(1, 2, 3);
  leaf.position.set(0, 0, -1);
  scene.add(group);
  group.add(leaf);
  scene.updateMatrixWorld(true);
  assert.equal(readPlacedMatrix(scene, leaf), leaf.matrixWorld);
  assert.deepEqual(
    new THREE.Vector3().setFromMatrixPosition(leaf.matrixWorld).toArray(),
    [1, 2, 2],
  );
  assert.equal(readPlacedMatrix(scene, scene), scene.matrixWorld);
});

test("has no placement for an object elsewhere or a non-affine matrix", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const stray: THREE.Object3D = new THREE.Object3D();
  assert.equal(readPlacedMatrix(scene, stray), undefined);
  const projected: THREE.Object3D = new THREE.Object3D();
  scene.add(projected);
  projected.matrixWorld.elements[3] = 0.5;
  assert.equal(readPlacedMatrix(scene, projected), undefined);
});
