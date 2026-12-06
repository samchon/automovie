import * as THREE from "three";

import { AutoMovieRenderFormationCyclePatchKey } from "../../scene/AutoMovieRenderFormationCyclePatchKey";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { isFormationCycleMaterial } from "./isFormationCycleMaterial";

describe("isFormationCycleMaterial", (): void => {
  test("recognizes the formation cycle patch beside other patches", (): void => {
    const material: THREE.Material = new THREE.MeshStandardMaterial();
    addRenderShaderPatch(material, { key: "other", apply: (): void => {} });
    addRenderShaderPatch(material, { key: AutoMovieRenderFormationCyclePatchKey, apply: (): void => {} });
    assert.equal(isFormationCycleMaterial(material), true);
  });

  test("rejects a material with no patch or only other patches", (): void => {
    const patched: THREE.Material = new THREE.MeshStandardMaterial();
    addRenderShaderPatch(patched, { key: "other", apply: (): void => {} });
    assert.equal(isFormationCycleMaterial(patched), false);
    assert.equal(isFormationCycleMaterial(new THREE.MeshBasicMaterial()), false);
  });
});
