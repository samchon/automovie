import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isInstancedMesh } from "./isInstancedMesh";

describe("isInstancedMesh", (): void => {
  test("recognizes an instanced mesh", (): void => {
    assert.equal(isInstancedMesh(new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 2)), true);
  });

  test("rejects a plain, skinned or batched mesh", (): void => {
    for (const object of [new THREE.Mesh(), new THREE.SkinnedMesh(), new THREE.BatchedMesh(1, 3)])
      assert.equal(isInstancedMesh(object), false, object.type);
  });
});
