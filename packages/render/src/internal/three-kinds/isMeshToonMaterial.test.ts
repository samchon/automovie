import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMeshToonMaterial } from "./isMeshToonMaterial";

describe("isMeshToonMaterial", (): void => {
  test("recognizes a toon material", (): void => {
    assert.equal(isMeshToonMaterial(new THREE.MeshToonMaterial()), true);
  });

  test("rejects the Phong and Lambert materials", (): void => {
    for (const material of [new THREE.MeshPhongMaterial(), new THREE.MeshLambertMaterial()])
      assert.equal(isMeshToonMaterial(material), false, material.type);
  });
});
