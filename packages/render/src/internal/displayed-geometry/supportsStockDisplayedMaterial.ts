import * as THREE from "three";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMaterial } from "../three-kinds/isMaterial";
import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";
import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { DUAL_QUATERNION_SHADER_KEY } from "./DUAL_QUATERNION_SHADER_KEY";
import { supportsStockDisplayedSurface } from "./supportsStockDisplayedSurface";

/**
 * Admit original opaque stock vertex paths with unchanged geometric output.
 */
export function supportsStockDisplayedMaterial(mesh: THREE.Mesh): boolean {
  const material: THREE.Material | THREE.Material[] = mesh.material;
  return (
    isMaterial(material) &&
    supportsStockDisplayedSurface(material) &&
    matchesStockDisplayShader(mesh, material) &&
    mesh.onBeforeRender === THREE.Object3D.prototype.onBeforeRender
  );
}

/**
 * A skinned surface must use the same admitted method in its draw path and
 * pose owner.
 */
function matchesStockDisplayShader(
  mesh: THREE.Mesh,
  material: THREE.Material,
): boolean {
  if (
    !isAutoMovieSkinnedMesh(mesh) ||
    mesh.method === "linear"
  )
    return (
      material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile
    );
  // The skinned material's own shader patches, each named by its key.
  const patches: readonly IAutoMovieRenderMaterialShaderPatch[] =
    readMaterialShaderPatches(material);
  return (
    patches.length === 1 &&
    patches[0]!.key === DUAL_QUATERNION_SHADER_KEY &&
    material.customProgramCacheKey() ===
      DUAL_QUATERNION_SHADER_KEY
  );
}
