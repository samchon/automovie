import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { followEdgeShell } from "./followEdgeShell";

test("copies the mesh's pose, visibility and morph weights onto its shell", () => {
  const mesh: THREE.Mesh = new THREE.Mesh();
  mesh.position.set(1, 2, 3);
  mesh.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.5);
  mesh.scale.set(2, 2, 2);
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  mesh.visible = false;
  mesh.morphTargetInfluences = [0.25, 0.75];
  const shell: THREE.Mesh = new THREE.Mesh();
  shell.morphTargetInfluences = [1, 1, 1];
  followEdgeShell(mesh, shell);
  assert.deepEqual(shell.position.toArray(), [1, 2, 3]);
  assert.deepEqual(shell.quaternion.toArray(), mesh.quaternion.toArray());
  assert.deepEqual(shell.scale.toArray(), [2, 2, 2]);
  assert.deepEqual(shell.matrix.elements, mesh.matrix.elements);
  assert.deepEqual([shell.matrixAutoUpdate, shell.matrixWorldNeedsUpdate, shell.visible], [false, true, false]);
  assert.deepEqual(shell.morphTargetInfluences, [0.25, 0.75]);
  assert.notEqual(shell.morphTargetInfluences, mesh.morphTargetInfluences);
});

test("copies an instanced mesh's count, instance matrices and bounds", () => {
  const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3);
  mesh.setMatrixAt(2, new THREE.Matrix4().makeTranslation(5, 0, 0));
  mesh.count = 2;
  mesh.computeBoundingSphere();
  const same: THREE.InstancedMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3);
  const array: THREE.InstancedBufferAttribute["array"] = same.instanceMatrix.array;
  followEdgeShell(mesh, same);
  assert.equal(same.count, 2);
  assert.equal(same.instanceMatrix.array, array);
  assert.deepEqual([...same.instanceMatrix.array], [...mesh.instanceMatrix.array]);
  assert.equal(same.instanceMatrix.version, 1);
  assert.deepEqual(same.boundingSphere?.center.toArray(), mesh.boundingSphere?.center.toArray());
  assert.notEqual(same.boundingSphere, mesh.boundingSphere);
  assert.equal(same.boundingBox, null);
  const smaller: THREE.InstancedMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1);
  followEdgeShell(mesh, smaller);
  assert.deepEqual([...smaller.instanceMatrix.array], [...mesh.instanceMatrix.array]);
});

test("syncs detached geometry onto the outline shell after applyShape", () => {
  const initial: THREE.BufferGeometry = new THREE.BoxGeometry(1, 1, 1);
  const detached: THREE.BufferGeometry = new THREE.BoxGeometry(2, 2, 2);
  const mesh: THREE.Mesh = new THREE.Mesh(initial);
  const shell: THREE.Mesh = mesh.clone(false);
  assert.strictEqual(shell.geometry, initial);
  mesh.geometry = detached;
  followEdgeShell(mesh, shell);
  assert.strictEqual(shell.geometry, detached);
  initial.dispose();
  detached.dispose();
});
