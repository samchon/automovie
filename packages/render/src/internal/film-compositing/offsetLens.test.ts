import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { offsetLens } from "./offsetLens";

test("moves the eye of a camera that stands by a matrix of its owner, or is of no class", () => {
  const placed: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 2, 0.5, 50);
  placed.matrixAutoUpdate = false;
  placed.matrix.makeTranslation(1, 2, 3);
  const custom: THREE.Camera = new THREE.Camera();
  custom.position.set(1, 2, 3);
  custom.projectionMatrix.copy(placed.projectionMatrix);
  custom.layers.set(3);
  for (const base of [placed, custom]) {
    const lens: THREE.PerspectiveCamera = offsetLens(new THREE.PerspectiveCamera(), base, { x: 0.5, y: 0 }, 4);
    assert.deepEqual(new THREE.Vector3().setFromMatrixPosition(lens.matrixWorld).toArray(), [1.5, 2, 3]);
    assert.equal(lens.layers.mask, base.layers.mask);
    assert.ok(Math.abs(lens.near - 0.5) < 1e-12 && Math.abs(lens.far - 50) < 1e-10);
    // The plane in focus keeps its picture.
    const before: THREE.Vector3 = new THREE.Vector3(1.4, 2.3, -1).project(base);
    const after: THREE.Vector3 = new THREE.Vector3(1.4, 2.3, -1).project(lens);
    assert.ok(Math.abs(before.x - after.x) < 1e-12 && Math.abs(before.y - after.y) < 1e-12);
  }
});

test("moves the eye across the base view and shears the projection toward the focus plane", () => {
  const base: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 2, 0.5, 50);
  base.position.set(0, 1, 5);
  base.rotation.y = Math.PI / 2;
  base.scale.set(2, 2, 2);
  const scratch: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  const lens: THREE.PerspectiveCamera = offsetLens(scratch, base, { x: 0.1, y: -0.2 }, 4);
  assert.equal(lens, scratch);
  // Turned a quarter about y, the base's right is -z and its up stays +y.
  lens.position.toArray().forEach((value: number, axis: number): void => {
    assert.ok(Math.abs(value - [0, 0.8, 4.9][axis]!) < 1e-12);
  });
  assert.ok(lens.quaternion.angleTo(base.quaternion) < 1e-12);
  assert.deepEqual(lens.scale.toArray(), [1, 1, 1]);
  const shear: number[] = lens.projectionMatrix.elements;
  const original: number[] = base.projectionMatrix.elements;
  assert.equal(shear[8], -(0.1 * original[0]!) / 4);
  assert.equal(shear[9], (0.2 * original[5]!) / 4);
  assert.deepEqual(shear.filter((_: number, index: number): boolean => index !== 8 && index !== 9), original.filter((_: number, index: number): boolean => index !== 8 && index !== 9));
  const identity: THREE.Matrix4 = lens.projectionMatrix.clone().multiply(lens.projectionMatrixInverse);
  identity.elements.forEach((value: number, index: number): void => {
    assert.ok(Math.abs(value - (index % 5 === 0 ? 1 : 0)) < 1e-12);
  });
});
