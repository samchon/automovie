import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMeshPhongMaterial } from "./isMeshPhongMaterial";

describe("isMeshPhongMaterial", (): void => {
  test("recognizes a Phong material", (): void => {
    assert.equal(isMeshPhongMaterial(new THREE.MeshPhongMaterial()), true);
  });

  test("rejects the Lambert, toon and standard materials", (): void => {
    for (const material of [new THREE.MeshLambertMaterial(), new THREE.MeshToonMaterial(), new THREE.MeshStandardMaterial()])
      assert.equal(isMeshPhongMaterial(material), false, material.type);
  });
});
