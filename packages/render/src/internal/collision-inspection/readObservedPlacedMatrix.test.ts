import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readObservedPlacedMatrix } from "./readObservedPlacedMatrix";

test("reads a placed object's drawn world matrix once and reuses it", () => {
  const scene: THREE.Scene = new THREE.Scene();
  const mesh: THREE.Mesh = new THREE.Mesh();
  mesh.position.set(1, 2, 3);
  scene.add(mesh);
  scene.updateMatrixWorld();
  const matrices: Map<THREE.Object3D, THREE.Matrix4 | undefined> = new Map();
  const first: THREE.Matrix4 | undefined = readObservedPlacedMatrix(scene, matrices, mesh);
  assert.equal(first, mesh.matrixWorld);
  assert.equal(matrices.get(mesh), mesh.matrixWorld);
  // A remembered answer is returned as remembered, without reading again.
  const stale: THREE.Matrix4 = new THREE.Matrix4();
  matrices.set(mesh, stale);
  assert.equal(readObservedPlacedMatrix(scene, matrices, mesh), stale);
});

test("remembers that an object outside the scene has no placement", () => {
  const matrices: Map<THREE.Object3D, THREE.Matrix4 | undefined> = new Map();
  const loose: THREE.Mesh = new THREE.Mesh();
  assert.equal(readObservedPlacedMatrix(new THREE.Scene(), matrices, loose), undefined);
  assert.equal(matrices.has(loose), true);
});
