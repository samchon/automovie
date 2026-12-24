import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { isSingularTransform } from "./isSingularTransform";

test("a regular transform is regular at every scale", (): void => {
  for (const scale of [1e-12, 1e-4, 1, 1e12]) {
    const matrix: THREE.Matrix4 = new THREE.Matrix4()
      .makeRotationAxis(new THREE.Vector3(1, 2, 3).normalize(), 0.7)
      .scale(new THREE.Vector3(scale, scale, scale));
    assert.equal(isSingularTransform(matrix), false);
    assert.equal(
      isSingularTransform(new THREE.Matrix3().setFromMatrix4(matrix)),
      false,
    );
  }
  assert.equal(
    isSingularTransform(new THREE.Matrix4().makeScale(1, 1e-9, 1e-9)),
    false,
  );
});

test("a transform with two equal columns or none is singular at every scale", (): void => {
  for (const scale of [0, 1e-12, 1, 1e12]) {
    const x: THREE.Vector3 = new THREE.Vector3(0.3, 0.7, -0.2).multiplyScalar(scale);
    const z: THREE.Vector3 = new THREE.Vector3(0.1, -0.9, 0.4).multiplyScalar(scale);
    assert.equal(
      isSingularTransform(new THREE.Matrix4().makeBasis(x, x, z)),
      true,
    );
  }
});
