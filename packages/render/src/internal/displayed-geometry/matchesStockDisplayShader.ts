import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { SPARSE_MORPH_SHADER_KEY } from "../skeletal-pose/SPARSE_MORPH_SHADER_KEY";
import { readEightSlotSkinning } from "../skeletal-pose/readEightSlotSkinning";
import { readSparseMorphMesh } from "../skeletal-pose/readSparseMorphMesh";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { DUAL_QUATERNION_SHADER_KEY } from "./DUAL_QUATERNION_SHADER_KEY";

const EIGHT_SLOT_LINEAR_SHADER_KEY: string =
  "automovie-eight-slot-linear-skinning";

/**
 * A skinned surface must use the same admitted method in its draw path and
 * pose owner.
 */
export function matchesStockDisplayShader(
  mesh: THREE.Mesh,
  material: THREE.Material,
): boolean {
  if (!isAutoMovieSkinnedMesh(mesh))
    return (
      material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile
    );
  const dual: boolean = mesh.method === "dual-quaternion";
  const eightSlot: boolean =
    readEightSlotSkinning(mesh) || mesh.geometry.hasAttribute("skinIndex1");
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
  const expectedKey: string = patches
    .map((patch: IAutoMovieRenderMaterialShaderPatch): string => patch.key)
    .join("+");
  if (material.customProgramCacheKey() !== expectedKey) return false;
  const keys: Set<string> = new Set(
    patches.map(
      (patch: IAutoMovieRenderMaterialShaderPatch): string => patch.key,
    ),
  );
  if (keys.size !== patches.length) return false;
  const needDual: boolean = dual;
  const needEightLinear: boolean = eightSlot && !dual;
  if (keys.has(DUAL_QUATERNION_SHADER_KEY) !== needDual) return false;
  if (keys.has(EIGHT_SLOT_LINEAR_SHADER_KEY) !== needEightLinear) return false;
  if (sparseMorph && !keys.has(SPARSE_MORPH_SHADER_KEY)) return false;
  for (const key of keys)
    if (
      key !== DUAL_QUATERNION_SHADER_KEY &&
      key !== EIGHT_SLOT_LINEAR_SHADER_KEY &&
      key !== SPARSE_MORPH_SHADER_KEY
    )
      return false;
  return true;
}
