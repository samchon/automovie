import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMeshDepthMaterial } from "./isMeshDepthMaterial";

describe("isMeshDepthMaterial", (): void => {
  test("recognizes a depth material", (): void => {
    assert.equal(isMeshDepthMaterial(new THREE.MeshDepthMaterial()), true);
  });

  test("rejects the distance and normal materials", (): void => {
    for (const material of [new THREE.MeshDistanceMaterial(), new THREE.MeshNormalMaterial()])
      assert.equal(isMeshDepthMaterial(material), false, material.type);
  });
});
