import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMeshBasicMaterial } from "./isMeshBasicMaterial";

describe("isMeshBasicMaterial", (): void => {
  test("recognizes an unlit basic material", (): void => {
    assert.equal(isMeshBasicMaterial(new THREE.MeshBasicMaterial()), true);
  });

  test("rejects lit, sprite and line materials", (): void => {
    for (const material of [new THREE.MeshLambertMaterial(), new THREE.SpriteMaterial(), new THREE.LineBasicMaterial()])
      assert.equal(isMeshBasicMaterial(material), false, material.type);
  });
});
