import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { offsetLens } from "./offsetLens";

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
