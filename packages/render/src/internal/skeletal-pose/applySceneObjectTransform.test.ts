import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applySceneObjectTransform } from "./applySceneObjectTransform";

describe("applySceneObjectTransform", (): void => {
  test("copies translation, x/y/z/w rotation and scale verbatim onto the object", (): void => {
    const object: THREE.Object3D = new THREE.Object3D();
    applySceneObjectTransform(object, {
      translation: { x: 1, y: -2, z: 3 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      scale: { x: 2, y: 1, z: 0.5 },
    });
    assert.deepEqual(object.position.toArray(), [1, -2, 3]);
    assert.deepEqual(object.quaternion.toArray(), [0, Math.SQRT1_2, 0, Math.SQRT1_2]);
    assert.deepEqual(object.scale.toArray(), [2, 1, 0.5]);
  });

  test("neither normalizes the rotation nor updates the matrices, which the host owns", (): void => {
    const object: THREE.Object3D = new THREE.Object3D();
    object.updateMatrix();
    applySceneObjectTransform(object, {
      translation: { x: 5, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 2 },
      scale: { x: 1, y: 1, z: 1 },
    });
    assert.equal(object.quaternion.w, 2);
    assert.deepEqual(object.matrix.toArray(), new THREE.Matrix4().toArray());
  });
});
