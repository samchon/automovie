import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMeshDistanceMaterial } from "./isMeshDistanceMaterial";

describe("isMeshDistanceMaterial", (): void => {
  test("recognizes a distance material", (): void => {
    assert.equal(isMeshDistanceMaterial(new THREE.MeshDistanceMaterial()), true);
  });

  test("rejects the depth and normal materials", (): void => {
    for (const material of [new THREE.MeshDepthMaterial(), new THREE.MeshNormalMaterial()])
      assert.equal(isMeshDistanceMaterial(material), false, material.type);
  });
});
