import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { finiteAffine } from "./finiteAffine";

describe("finiteAffine", (): void => {
  test("accepts an invertible affine matrix", (): void => {
    const matrix: THREE.Matrix4 = new THREE.Matrix4().compose(
      new THREE.Vector3(1, 2, 3),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.5),
      new THREE.Vector3(2, -1, 0.5),
    );
    assert.equal(finiteAffine(matrix), true);
  });

  test("refuses a singular affine matrix", (): void => {
    assert.equal(finiteAffine(new THREE.Matrix4().makeScale(1, 0, 1)), false);
  });

  test("refuses a projective bottom row", (): void => {
    for (const index of [3, 7, 11]) {
      const matrix: THREE.Matrix4 = new THREE.Matrix4();
      matrix.elements[index] = 0.25;
      assert.equal(finiteAffine(matrix), false);
    }
    const scaled: THREE.Matrix4 = new THREE.Matrix4();
    scaled.elements[15] = 2;
    assert.equal(finiteAffine(scaled), false);
  });
});
