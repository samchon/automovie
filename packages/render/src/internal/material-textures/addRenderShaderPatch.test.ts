import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";
import { addRenderShaderPatch } from "./addRenderShaderPatch";
import { readMaterialShaderPatches } from "./readMaterialShaderPatches";

function patch(key: string): IAutoMovieRenderMaterialShaderPatch {
  return { key, apply: (): void => {} };
}

describe("addRenderShaderPatch", (): void => {
  test("appends patches in order and keys the program by their keys", (): void => {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const wear: IAutoMovieRenderMaterialShaderPatch = patch("wear");
    const relief: IAutoMovieRenderMaterialShaderPatch = patch("relief");
    addRenderShaderPatch(material, wear);
    addRenderShaderPatch(material, relief);
    assert.deepEqual(readMaterialShaderPatches(material), [wear, relief]);
    assert.equal(material.customProgramCacheKey(), "wear+relief");
  });

  test("replaces a patch with the same key by moving the new one to the end", (): void => {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const first: IAutoMovieRenderMaterialShaderPatch = patch("wear");
    const relief: IAutoMovieRenderMaterialShaderPatch = patch("relief");
    const second: IAutoMovieRenderMaterialShaderPatch = patch("wear");
    addRenderShaderPatch(material, first);
    addRenderShaderPatch(material, relief);
    addRenderShaderPatch(material, second);
    assert.deepEqual(readMaterialShaderPatches(material), [relief, second]);
    assert.equal(readMaterialShaderPatches(material)[1], second);
    assert.equal(material.customProgramCacheKey(), "relief+wear");
  });

  test("leaves an earlier list untouched when it adds", (): void => {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    addRenderShaderPatch(material, patch("wear"));
    const before: readonly IAutoMovieRenderMaterialShaderPatch[] = readMaterialShaderPatches(material);
    addRenderShaderPatch(material, patch("relief"));
    assert.equal(before.length, 1);
    assert.notEqual(readMaterialShaderPatches(material), before);
  });
});
