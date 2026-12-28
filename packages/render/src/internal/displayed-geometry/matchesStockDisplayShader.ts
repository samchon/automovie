import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import { ABSORBING_CHANNEL_PATCH } from "../material-textures/ABSORBING_CHANNEL_PATCH";
import { READABLE_VERTEX_PATCHES } from "../material-textures/READABLE_VERTEX_PATCHES";
import { compileRenderShaderPatches } from "../material-textures/compileRenderShaderPatches";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { shaderPatchKey } from "../material-textures/shaderPatchKey";
import { readSkinRest } from "../scene-assembly/readSkinRest";
import { SKIN_NORMAL_SHADER_KEY } from "../skeletal-pose/SKIN_NORMAL_SHADER_KEY";
import { SKIN_REST_SHADER_KEY } from "../skeletal-pose/SKIN_REST_SHADER_KEY";
import { SPARSE_MORPH_SHADER_KEY } from "../skeletal-pose/SPARSE_MORPH_SHADER_KEY";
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
  const rest: boolean =
    isAutoMovieSkinnedMesh(mesh) && readSkinRest(mesh.geometry) !== undefined;
  const sparseMorph: boolean = readSparseMorphMesh(mesh);
  const patches: readonly IAutoMovieRenderMaterialShaderPatch[] =
    readMaterialShaderPatches(material);
  if (patches.length === 0)
    return (
      !dual &&
      !rest &&
      !sparseMorph &&
      material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile
    );
  if (material.onBeforeCompile !== compileRenderShaderPatches) return false;
  const count: number = patches.length;
  let expectedCacheKey: string = "";
  let hasDual: boolean = false;
  let hasRest: boolean = false;
  let hasSparseMorph: boolean = false;
  const seenKeys: Set<string> | null = count > 4 ? new Set<string>() : null;
  for (let i: number = 0; i < count; ++i) {
    const patch: IAutoMovieRenderMaterialShaderPatch = patches[i]!;
    const key: string = patch.key;
    if (seenKeys !== null) {
      if (seenKeys.has(key)) return false;
      seenKeys.add(key);
    } else {
      for (let prev: number = 0; prev < i; ++prev)
        if (patches[prev]!.key === key) return false;
    }
    if (key === DUAL_QUATERNION_SHADER_KEY) hasDual = true;
    else if (key === SKIN_REST_SHADER_KEY) hasRest = true;
    else if (key === SPARSE_MORPH_SHADER_KEY) hasSparseMorph = true;
    if (patch !== ABSORBING_CHANNEL_PATCH) {
      if (!READABLE_VERTEX_PATCHES.has(patch)) return false;
      if (
        purpose === "stock" &&
        key !== DUAL_QUATERNION_SHADER_KEY &&
        key !== SKIN_NORMAL_SHADER_KEY &&
        key !== SKIN_REST_SHADER_KEY &&
        key !== SPARSE_MORPH_SHADER_KEY
      )
        return false;
    }
    const piece: string = shaderPatchKey(patch);
    expectedCacheKey = i === 0 ? piece : `${expectedCacheKey}+${piece}`;
  }
  if (hasDual !== dual) return false;
  if (rest && !hasRest) return false;
  if (sparseMorph && !hasSparseMorph) return false;
  if (material.customProgramCacheKey() !== expectedCacheKey) return false;
  return true;
}
