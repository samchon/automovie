import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";
import { MATERIAL_SHADER_PATCHES } from "./MATERIAL_SHADER_PATCHES";
import { applyRenderShaderPatches } from "./applyRenderShaderPatches";
import { readMaterialShaderPatches } from "./readMaterialShaderPatches";

/** Register a material shader patch in stable key order. */
export function addRenderShaderPatch(
  material: THREE.Material,
  patch: IAutoMovieRenderMaterialShaderPatch,
): void {
  const patches: IAutoMovieRenderMaterialShaderPatch[] = [
    ...readMaterialShaderPatches(material).filter(
      (one: IAutoMovieRenderMaterialShaderPatch): boolean =>
        one.key !== patch.key,
    ),
    patch,
  ];
  MATERIAL_SHADER_PATCHES.set(material, patches);
  material.onBeforeCompile = (
    shader: THREE.WebGLProgramParametersWithUniforms,
  ): void => {
    applyRenderShaderPatches(patches, shader);
  };
  material.customProgramCacheKey = (): string =>
    patches
      .map((one: IAutoMovieRenderMaterialShaderPatch): string => one.key)
      .join("+");
}
