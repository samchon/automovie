import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hasMaterialDisplacement } from "./hasMaterialDisplacement";

describe("hasMaterialDisplacement", (): void => {
  test("detects a material that displaces by a map", (): void => {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    material.displacementMap = new THREE.Texture();
    assert.equal(hasMaterialDisplacement(material), true);
  });

  test("passes a material whose displacement slot is empty or absent", (): void => {
    assert.equal(hasMaterialDisplacement(new THREE.MeshStandardMaterial()), false);
    assert.equal(hasMaterialDisplacement(new THREE.MeshBasicMaterial()), false);
  });
});
