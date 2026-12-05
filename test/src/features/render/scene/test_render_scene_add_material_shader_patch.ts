import {
  AutoMovieRenderMaterial,
  type IAutoMovieRenderMaterialShaderPatch,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import { MeshBasicMaterial } from "three";

import { readMaterialShaderPatches } from "../../../../../packages/render/src/internal/material-textures/readMaterialShaderPatches";

/**
 * Shader registration preserves order until one key is registered again.
 *
 * Scenarios:
 *
 * 1. Two keys compile in their registration order and name the program key in that
 *    same order.
 * 2. Replacing the first key keeps the other patch and adds the replacement once
 *    at the end. Other materials do not inherit either registration.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names insertion, replacement order and per-material isolation.
 * @evidence contracts/development/testing.md#behavioral-verification Registers two named patches and a replacement on a Three.js material. Reads back the actual registration objects and program cache key. A second material supplies the isolation control.
 * @evidence contracts/development/testing.md#independent-expectations The first two objects must appear in insertion order as first+second. Replacing first should leave exactly second then the new first, with second+first as the key. The untouched material starts and stays empty.
 */
export function test_render_scene_add_material_shader_patch(): void {
  const material: MeshBasicMaterial = new MeshBasicMaterial();
  const untouched: MeshBasicMaterial = new MeshBasicMaterial();
  const first: IAutoMovieRenderMaterialShaderPatch = {
    key: "first",
    apply: () => {},
  };
  const second: IAutoMovieRenderMaterialShaderPatch = {
    key: "second",
    apply: () => {},
  };
  const replacement: IAutoMovieRenderMaterialShaderPatch = {
    key: "first",
    apply: () => {},
  };

  AutoMovieRenderMaterial.addShaderPatch(material, first);
  AutoMovieRenderMaterial.addShaderPatch(material, second);
  const original: readonly IAutoMovieRenderMaterialShaderPatch[] =
    readMaterialShaderPatches(material);
  TestValidator.predicate(
    "original registration order",
    original[0] === first && original[1] === second,
  );
  TestValidator.equals(
    "original program key",
    material.customProgramCacheKey(),
    "first+second",
  );

  AutoMovieRenderMaterial.addShaderPatch(material, replacement);
  const registered: readonly IAutoMovieRenderMaterialShaderPatch[] =
    readMaterialShaderPatches(material);
  TestValidator.predicate(
    "replacement is unique and last",
    registered.length === 2 &&
      registered[0] === second &&
      registered[1] === replacement,
  );
  TestValidator.equals(
    "replacement program key",
    material.customProgramCacheKey(),
    "second+first",
  );
  TestValidator.equals(
    "another material remains untouched",
    readMaterialShaderPatches(untouched),
    [],
  );
}
