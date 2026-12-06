import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMeshPhysicalMaterial } from "./isMeshPhysicalMaterial";

describe("isMeshPhysicalMaterial", (): void => {
  test("recognizes a physical material", (): void => {
    assert.equal(isMeshPhysicalMaterial(new THREE.MeshPhysicalMaterial()), true);
  });

  test("rejects its standard base and other materials", (): void => {
    for (const material of [new THREE.MeshStandardMaterial(), new THREE.MeshBasicMaterial()])
      assert.equal(isMeshPhysicalMaterial(material), false, material.type);
  });
});
