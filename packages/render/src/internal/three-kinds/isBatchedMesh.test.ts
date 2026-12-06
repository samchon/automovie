import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isBatchedMesh } from "./isBatchedMesh";

describe("isBatchedMesh", (): void => {
  test("recognizes a batched mesh", (): void => {
    assert.equal(isBatchedMesh(new THREE.BatchedMesh(1, 3)), true);
  });

  test("rejects a plain or instanced mesh", (): void => {
    for (const object of [
      new THREE.Mesh(),
      new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 1),
    ])
      assert.equal(isBatchedMesh(object), false, object.type);
  });
});
