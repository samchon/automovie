import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isRawShaderMaterial } from "./isRawShaderMaterial";

describe("isRawShaderMaterial", (): void => {
  test("recognizes a raw shader material", (): void => {
    assert.equal(isRawShaderMaterial(new THREE.RawShaderMaterial()), true);
  });

  test("rejects its shader base and built-in materials", (): void => {
    for (const material of [new THREE.ShaderMaterial(), new THREE.MeshBasicMaterial()])
      assert.equal(isRawShaderMaterial(material), false, material.type);
  });
});
