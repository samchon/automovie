import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isAffineMatrix } from "./isAffineMatrix";

describe("isAffineMatrix", (): void => {
  test("admits a composed translation, rotation and scale, and the identity", (): void => {
    const composed: THREE.Matrix4 = new THREE.Matrix4().compose(
      new THREE.Vector3(1, 2, 3),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.7),
      new THREE.Vector3(2, -1, 0.5),
    );
    assert.equal(isAffineMatrix(composed), true);
    assert.equal(isAffineMatrix(new THREE.Matrix4()), true);
  });

  test("refuses each bottom-row element off (0, 0, 0, 1), as a projection carries", (): void => {
    for (const index of [3, 7, 11]) {
      const matrix: THREE.Matrix4 = new THREE.Matrix4();
      matrix.elements[index] = 1e-9;
      assert.equal(isAffineMatrix(matrix), false, String(index));
    }
    const scaled: THREE.Matrix4 = new THREE.Matrix4();
    scaled.elements[15] = 2;
    assert.equal(isAffineMatrix(scaled), false);
    assert.equal(isAffineMatrix(new THREE.PerspectiveCamera().projectionMatrix), false);
  });
});
