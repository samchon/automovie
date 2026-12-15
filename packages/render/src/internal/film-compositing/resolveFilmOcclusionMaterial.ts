import * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import { applyFormationCycleMaterial } from "../formation-instancing/applyFormationCycleMaterial";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { applyMaskCoverage } from "../material-textures/applyMaskCoverage";
import { applyDualQuaternionSkinning } from "../skeletal-pose/applyDualQuaternionSkinning";
import { applyEightSlotSkinning } from "../skeletal-pose/applyEightSlotSkinning";
import { applySparseMorphMaterial } from "../skeletal-pose/applySparseMorphMaterial";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";

/**
 * Return the stage's cached double-sided view-space normal material matching a
 * mesh's vertex deformation patches (formation cycle, dual-quaternion or
 * eight-slot skinning, and CSR sparse GPU morph targets).
 *
 * Plain meshes reuse `stage.normal`. Masked groups own separate uniform
 * tables keyed by source, UV layout and deformation. Release a variant when
 * it leaves the draw set or the stage is disposed.
 */
export function resolveFilmOcclusionMaterial(
  stage: IFilmIndirectStage,
  cycle: IAutoMovieRenderFormationCycle | null,
  dual: boolean,
  eight: boolean,
  sparse: boolean,
  source?: THREE.Material,
): THREE.MeshNormalMaterial {
  const mask: THREE.MeshStandardMaterial | undefined =
    source !== undefined && source.alphaTest > 0
      ? source as THREE.MeshStandardMaterial
      : undefined;
  if (cycle === null && !dual && !eight && !sparse && mask === undefined)
    return stage.normal;
  let byMode: Map<string, THREE.MeshNormalMaterial> | undefined =
    stage.normalVariants.get(cycle);
  if (byMode === undefined) {
    byMode = new Map<string, THREE.MeshNormalMaterial>();
    stage.normalVariants.set(cycle, byMode);
  }
  const key: string = `${dual}:${eight}:${sparse}` +
    (mask === undefined ? "" :
      `:${mask.id}:${mask.map?.channel}:${mask.alphaMap?.channel}:${mask.vertexColors}`);
  const cached: THREE.MeshNormalMaterial | undefined = byMode.get(key);
  const material: THREE.MeshNormalMaterial = cached ?? new THREE.MeshNormalMaterial({
    side: THREE.DoubleSide,
  });
  if (mask !== undefined)
    Object.assign(material, {
      opacity: mask.opacity,
      map: mask.map ?? null,
      alphaMap: mask.alphaMap ?? null,
      alphaTest: mask.alphaTest,
      vertexColors: mask.vertexColors,
    });
  if (cached !== undefined) return cached;
  if (mask !== undefined)
    addRenderShaderPatch(material, {
      key: "automovie-normal-mask",
      apply: (shader): void => applyMaskCoverage(shader, true),
    });
  if (cycle !== null) applyFormationCycleMaterial(material, cycle);
  if (eight) applyEightSlotSkinning(material, dual);
  else if (dual) applyDualQuaternionSkinning(material);
  if (sparse) applySparseMorphMaterial(material);
  byMode.set(key, material);
  return material;
}
