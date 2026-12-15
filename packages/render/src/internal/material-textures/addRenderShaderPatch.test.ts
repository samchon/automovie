import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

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

  test("keeps material.clone() and toJSON() clean without leaking functionless patch records into userData", (): void => {
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    let originalRuns: number = 0;
    let cloneRuns: number = 0;
    try {
      addRenderShaderPatch(material, {
        key: "original",
        apply: (): void => {
          ++originalRuns;
        },
      });
      assert.equal(material.userData.shaderPatches, undefined);
      const serialized: unknown = material.toJSON();
      assert.ok(serialized !== null && typeof serialized === "object");

      const cloned: THREE.MeshStandardMaterial = material.clone();
      try {
        assert.deepEqual(readMaterialShaderPatches(cloned), []);
        assert.equal(cloned.userData.shaderPatches, undefined);
        addRenderShaderPatch(cloned, {
          key: "cloned",
          apply: (): void => {
            ++cloneRuns;
          },
        });
        assert.deepEqual(
          readMaterialShaderPatches(cloned).map(
            (entry: IAutoMovieRenderMaterialShaderPatch): string => entry.key,
          ),
          ["cloned"],
        );
        cloned.onBeforeCompile(
          { vertexShader: "", fragmentShader: "", uniforms: {} } as unknown as THREE.WebGLProgramParametersWithUniforms,
          {} as THREE.WebGLRenderer,
        );
        assert.equal(cloneRuns, 1);
        assert.equal(originalRuns, 0);
      } finally {
        cloned.dispose();
      }
    } finally {
      material.dispose();
    }
  });
});
