import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readDualQuaternionSkinning } from "./readDualQuaternionSkinning";

describe("readDualQuaternionSkinning", (): void => {
  test("reads the builder's dual-quaternion flag", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh();
    mesh.userData.automovieDualQuaternionSkinning = true;
    assert.equal(readDualQuaternionSkinning(mesh), true);
  });

  test("admits only the literal true, never a foreign truthy value", (): void => {
    assert.equal(readDualQuaternionSkinning(new THREE.Mesh()), false);
    for (const value of [false, "true", 1, {}]) {
      const mesh: THREE.Mesh = new THREE.Mesh();
      mesh.userData.automovieDualQuaternionSkinning = value;
      assert.equal(readDualQuaternionSkinning(mesh), false, JSON.stringify(value));
    }
  });
});
