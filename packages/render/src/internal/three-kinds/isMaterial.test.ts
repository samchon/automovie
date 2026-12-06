import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMaterial } from "./isMaterial";

describe("isMaterial", (): void => {
  test("recognizes one material in a mesh's material slot", (): void => {
    for (const material of [new THREE.MeshBasicMaterial(), new THREE.ShaderMaterial(), new THREE.MeshPhysicalMaterial()])
      assert.equal(isMaterial(material), true, material.type);
  });

  test("rejects a material list, even of one or none", (): void => {
    const one: THREE.Material = new THREE.MeshBasicMaterial();
    for (const list of [[one], [one, new THREE.MeshStandardMaterial()], []]) assert.equal(isMaterial(list), false, String(list.length));
  });
});
