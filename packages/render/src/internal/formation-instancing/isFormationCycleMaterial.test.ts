import * as THREE from "three";

import { FORMATION_CYCLE_PATCH_KEY } from "./FORMATION_CYCLE_PATCH_KEY";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { isFormationCycleMaterial } from "./isFormationCycleMaterial";

describe("isFormationCycleMaterial", (): void => {
  test("recognizes the formation cycle patch beside other patches", (): void => {
    const material: THREE.Material = new THREE.MeshStandardMaterial();
    addRenderShaderPatch(material, { key: "other", apply: (): void => {} });
    addRenderShaderPatch(material, { key: FORMATION_CYCLE_PATCH_KEY, apply: (): void => {} });
    assert.equal(isFormationCycleMaterial(material), true);
  });

  test("rejects a material with no patch or only other patches", (): void => {
    const patched: THREE.Material = new THREE.MeshStandardMaterial();
    addRenderShaderPatch(patched, { key: "other", apply: (): void => {} });
    assert.equal(isFormationCycleMaterial(patched), false);
    assert.equal(isFormationCycleMaterial(new THREE.MeshBasicMaterial()), false);
  });
});
