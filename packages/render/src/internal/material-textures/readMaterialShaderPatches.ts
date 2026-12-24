import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import { MATERIAL_SHADER_PATCHES } from "./MATERIAL_SHADER_PATCHES";
import { NO_SHADER_PATCHES } from "./NO_SHADER_PATCHES";

/**
 * The shader patches `AutoMovieRenderMaterial.addShaderPatch` has put on a material, in the
 * order they run, or none. It is the same list until a patch is added or taken away.
 *
 * A caller can run them on a bare shader source through
 * `AutoMovieRenderMaterial.applyShaderPatches` to read the program a material will compile.
 */
export function readMaterialShaderPatches(
  material: THREE.Material,
): readonly IAutoMovieRenderMaterialShaderPatch[] {
  return MATERIAL_SHADER_PATCHES.get(material) ?? NO_SHADER_PATCHES;
}
