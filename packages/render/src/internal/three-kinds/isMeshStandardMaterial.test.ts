import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMeshStandardMaterial } from "./isMeshStandardMaterial";

describe("isMeshStandardMaterial", (): void => {
  test("recognizes a standard material and the physical material that derives from it", (): void => {
    assert.equal(isMeshStandardMaterial(new THREE.MeshStandardMaterial()), true);
    assert.equal(isMeshStandardMaterial(new THREE.MeshPhysicalMaterial()), true);
  });

  test("rejects the other surface materials", (): void => {
    for (const material of [new THREE.MeshBasicMaterial(), new THREE.MeshPhongMaterial(), new THREE.MeshLambertMaterial(), new THREE.ShaderMaterial()])
      assert.equal(isMeshStandardMaterial(material), false, material.type);
  });
});
