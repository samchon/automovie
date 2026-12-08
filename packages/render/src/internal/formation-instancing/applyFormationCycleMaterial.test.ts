import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieRenderFormationCycle,
  type IAutoMovieRenderFormationCycle,
} from "../../index";
import * as THREE from "three";

import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { createFormationCycleLiteral } from "../test/render/createFormationCycleLiteral";

/**
 * `applyFormationCycleMaterial` registers the cycle injection as one keyed
 * shader patch, so applying it again replaces it instead of injecting twice.
 *
 * Scenarios, on a fresh basic material and the smallest cycle:
 *
 * 1. Applied once, the material carries one patch, keyed
 *    `automovie-formation-cycle`, which is its program key, and the compiled
 *    vertex source declares the cycle's uniforms once and binds its texture.
 * 2. Applied a second time, it still carries one patch, the program key is
 *    unchanged and the compiled source declares the uniforms once.
 *
 */
test("patches a formation material to sample its cycle per instance", (): void => {
  const cycle: IAutoMovieRenderFormationCycle = createFormationCycleLiteral();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  function declarations(): number {
    return (
      compileMaterialShaderSource(
        material,
        THREE.ShaderLib.basic,
      ).vertexShader.split("uniform float automovieCycleTurn;").length - 1
    );
  }
  AutoMovieRenderFormationCycle.applyFormationCycleMaterial(material, cycle);
  assert.deepEqual([
      readMaterialShaderPatches(material).length,
      material.customProgramCacheKey(),
      declarations(),
      compileMaterialShaderSource(material, THREE.ShaderLib.basic).uniforms
        .automovieCycleTexture === cycle.uniforms.automovieCycleTexture,
    ],
    [1, "automovie-formation-cycle", 1, true],
  );
  AutoMovieRenderFormationCycle.applyFormationCycleMaterial(material, cycle);
  assert.deepEqual([
      readMaterialShaderPatches(material).length,
      material.customProgramCacheKey(),
      declarations(),
    ],
    [1, "automovie-formation-cycle", 1],
  );
  material.dispose();
});
