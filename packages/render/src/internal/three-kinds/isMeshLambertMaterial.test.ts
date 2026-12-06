import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMeshLambertMaterial } from "./isMeshLambertMaterial";

describe("isMeshLambertMaterial", (): void => {
  test("recognizes a Lambert material", (): void => {
    assert.equal(isMeshLambertMaterial(new THREE.MeshLambertMaterial()), true);
  });

  test("rejects the Phong, toon and basic materials", (): void => {
    for (const material of [new THREE.MeshPhongMaterial(), new THREE.MeshToonMaterial(), new THREE.MeshBasicMaterial()])
      assert.equal(isMeshLambertMaterial(material), false, material.type);
  });
});
