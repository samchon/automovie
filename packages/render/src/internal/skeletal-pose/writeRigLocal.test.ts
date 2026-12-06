import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { writeRigLocal } from "./writeRigLocal";

describe("writeRigLocal", (): void => {
  test("writes the local translation and rotation, resets the scale and refreshes the matrix", (): void => {
    const target: THREE.Object3D = new THREE.Object3D();
    target.scale.set(2, 3, 4);
    writeRigLocal(target, { translation: [1, 2, 3], rotation: [0, 0, 0, 1] });
    assert.deepEqual(target.position.toArray(), [1, 2, 3]);
    assert.deepEqual(target.quaternion.toArray(), [0, 0, 0, 1]);
    assert.deepEqual(target.scale.toArray(), [1, 1, 1]);
    assert.deepEqual(target.matrix.elements.slice(12, 15), [1, 2, 3]);
  });
});
