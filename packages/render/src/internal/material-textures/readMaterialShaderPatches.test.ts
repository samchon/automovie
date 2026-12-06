import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";
import { readMaterialShaderPatches } from "./readMaterialShaderPatches";

describe("readMaterialShaderPatches", (): void => {
  test("reads the stored list by identity and an empty list for an unpatched material", (): void => {
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    assert.deepEqual(readMaterialShaderPatches(material), []);
    const patches: IAutoMovieRenderMaterialShaderPatch[] = [{ key: "wear", apply: (): void => {} }];
    material.userData.shaderPatches = patches;
    assert.equal(readMaterialShaderPatches(material), patches);
  });
});
