import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { DUAL_QUATERNION_SHADER_KEY } from "./DUAL_QUATERNION_SHADER_KEY";

/**
 * A skinned surface must use the same admitted method in its draw path and
 * pose owner.
 */
export function matchesStockDisplayShader(
  mesh: THREE.Mesh,
  material: THREE.Material,
): boolean {
  if (!isAutoMovieSkinnedMesh(mesh) || mesh.method === "linear")
    return (
      material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile
    );
  // The skinned material's own shader patches, each named by its key.
  const patches: readonly IAutoMovieRenderMaterialShaderPatch[] =
    readMaterialShaderPatches(material);
  return (
    patches.length === 1 &&
    patches[0]!.key === DUAL_QUATERNION_SHADER_KEY &&
    material.customProgramCacheKey() === DUAL_QUATERNION_SHADER_KEY
  );
}
