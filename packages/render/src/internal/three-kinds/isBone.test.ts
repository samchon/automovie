import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isBone } from "./isBone";

describe("isBone", (): void => {
  test("recognizes a bone", (): void => {
    assert.equal(isBone(new THREE.Bone()), true);
  });

  test("rejects a plain node and a skinned mesh", (): void => {
    for (const object of [new THREE.Object3D(), new THREE.Group(), new THREE.SkinnedMesh()])
      assert.equal(isBone(object), false, object.type);
  });
});
