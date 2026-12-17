import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import { ABSORBING_CHANNEL_PATCH } from "../material-textures/ABSORBING_CHANNEL_PATCH";
import { READABLE_VERTEX_PATCHES } from "../material-textures/READABLE_VERTEX_PATCHES";
import { compileRenderShaderPatches } from "../material-textures/compileRenderShaderPatches";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { shaderPatchKey } from "../material-textures/shaderPatchKey";
import { SPARSE_MORPH_SHADER_KEY } from "../skeletal-pose/SPARSE_MORPH_SHADER_KEY";
import { readEightSlotSkinning } from "../skeletal-pose/readEightSlotSkinning";
import { readSparseMorphMesh } from "../skeletal-pose/readSparseMorphMesh";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isShaderMaterial } from "../three-kinds/isShaderMaterial";
import { DUAL_QUATERNION_SHADER_KEY } from "./DUAL_QUATERNION_SHADER_KEY";

/**
 * A displayed surface must use the same admitted vertex method in its draw
 * path and CPU reader, covering both skinned meshes and unskinned meshes with
 * CSR sparse morph targets. A geometric ray needs only vertex agreement.
 * Stock coverage checks also restrict material shading.
 */
export function matchesStockDisplayShader(
  mesh: THREE.Mesh,
  material: THREE.Material,
  purpose: "stock" | "ray" = "stock",
): boolean {
  if (isShaderMaterial(material)) return false;
  const dual: boolean =
    isAutoMovieSkinnedMesh(mesh) && mesh.method === "dual-quaternion";
  const eightSlot: boolean =
    isAutoMovieSkinnedMesh(mesh) &&
    (readEightSlotSkinning(mesh) || mesh.geometry.hasAttribute("skinIndex1"));
  const sparseMorph: boolean = readSparseMorphMesh(mesh);
  const patches: readonly IAutoMovieRenderMaterialShaderPatch[] =
    readMaterialShaderPatches(material);
  if (patches.length === 0)
    return (
      !dual &&
      !eightSlot &&
      !sparseMorph &&
      material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile
    );
  if (material.onBeforeCompile !== compileRenderShaderPatches) return false;
  const ordered: string[] = patches.map(
    (patch: IAutoMovieRenderMaterialShaderPatch): string => patch.key,
  );
  if (
    material.customProgramCacheKey() !==
    patches.map(shaderPatchKey).join("+")
  )
    return false;
  const keys: Set<string> = new Set(ordered);
  if (keys.size !== patches.length) return false;
  const needDual: boolean = dual;
  const needEightLinear: boolean = eightSlot && !dual;
  if (keys.has(DUAL_QUATERNION_SHADER_KEY) !== needDual) return false;
  if (keys.has(EIGHT_SLOT_LINEAR_SHADER_KEY) !== needEightLinear) return false;
  if (sparseMorph && !keys.has(SPARSE_MORPH_SHADER_KEY)) return false;
  for (const patch of patches) {
    if (patch === ABSORBING_CHANNEL_PATCH) continue;
    if (!READABLE_VERTEX_PATCHES.has(patch)) return false;
    if (
      purpose === "stock" &&
      patch.key !== DUAL_QUATERNION_SHADER_KEY &&
      patch.key !== EIGHT_SLOT_LINEAR_SHADER_KEY &&
      patch.key !== SPARSE_MORPH_SHADER_KEY
    )
      return false;
  }
  return true;
}

const EIGHT_SLOT_LINEAR_SHADER_KEY: string =
  "automovie-eight-slot-linear-skinning";
