import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import { supportsStockDisplayedSurface } from "../displayed-geometry/supportsStockDisplayedSurface";
import { isFormationCycleMaterial } from "../formation-instancing/isFormationCycleMaterial";
import { ABSORBING_CHANNEL_PATCH } from "../material-textures/ABSORBING_CHANNEL_PATCH";
import { compileRenderShaderPatches } from "../material-textures/compileRenderShaderPatches";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { hasGeometryMorphTargets } from "../scene-assembly/hasGeometryMorphTargets";

/**
 * The envelope follows the stock or formation vertex law. The engine's
 * absorption fragment patch leaves either law unchanged.
 */
export function admits(mesh: THREE.InstancedMesh, cyclic: boolean): boolean {
  if (
    mesh.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender ||
    hasGeometryMorphTargets(mesh.geometry)
  )
    return false;
  if (Array.isArray(mesh.material)) {
    if (mesh.material.length === 0) return false;
    for (let i: number = 0; i < mesh.material.length; ++i)
      if (!admitsMaterial(mesh.material[i]!, cyclic)) return false;
    return true;
  }
  return admitsMaterial(mesh.material, cyclic);
}

function admitsMaterial(material: THREE.Material, cyclic: boolean): boolean {
  if (!supportsStockDisplayedSurface(material, "collision")) return false;
  const patches: readonly IAutoMovieRenderMaterialShaderPatch[] =
    readMaterialShaderPatches(material);
  if (patches.length === 0)
    return (
      !cyclic &&
      material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile
    );
  if (material.onBeforeCompile !== compileRenderShaderPatches) return false;
  const count: number =
    patches.length - (patches.includes(ABSORBING_CHANNEL_PATCH) ? 1 : 0);
  return cyclic
    ? count === 1 && isFormationCycleMaterial(patches)
    : count === 0;
}
