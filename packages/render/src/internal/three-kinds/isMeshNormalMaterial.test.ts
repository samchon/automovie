import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMeshNormalMaterial } from "./isMeshNormalMaterial";

describe("isMeshNormalMaterial", (): void => {
  test("recognizes a normal material", (): void => {
    assert.equal(isMeshNormalMaterial(new THREE.MeshNormalMaterial()), true);
  });

  test("rejects the depth and basic materials", (): void => {
    for (const material of [new THREE.MeshDepthMaterial(), new THREE.MeshBasicMaterial()])
      assert.equal(isMeshNormalMaterial(material), false, material.type);
  });
});
