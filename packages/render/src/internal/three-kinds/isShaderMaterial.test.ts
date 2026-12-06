import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isShaderMaterial } from "./isShaderMaterial";

describe("isShaderMaterial", (): void => {
  test("recognizes a shader material and the raw shader material that derives from it", (): void => {
    assert.equal(isShaderMaterial(new THREE.ShaderMaterial()), true);
    assert.equal(isShaderMaterial(new THREE.RawShaderMaterial()), true);
  });

  test("rejects built-in materials", (): void => {
    for (const material of [new THREE.MeshStandardMaterial(), new THREE.MeshBasicMaterial(), new THREE.PointsMaterial()])
      assert.equal(isShaderMaterial(material), false, material.type);
  });
});
