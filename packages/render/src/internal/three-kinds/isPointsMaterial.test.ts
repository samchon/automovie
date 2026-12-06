import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isPointsMaterial } from "./isPointsMaterial";

describe("isPointsMaterial", (): void => {
  test("recognizes a point-cloud material", (): void => {
    assert.equal(isPointsMaterial(new THREE.PointsMaterial()), true);
  });

  test("rejects the sprite and basic mesh materials", (): void => {
    for (const material of [new THREE.SpriteMaterial(), new THREE.MeshBasicMaterial()])
      assert.equal(isPointsMaterial(material), false, material.type);
  });
});
