import * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/IAutoMovieRenderFormationCycle";
import { applyFormationCycleMaterial } from "../formation-instancing/applyFormationCycleMaterial";
import { applyDualQuaternionSkinning } from "../skeletal-pose/applyDualQuaternionSkinning";
import { applyEightSlotSkinning } from "../skeletal-pose/applyEightSlotSkinning";
import { applySparseMorphMaterial } from "../skeletal-pose/applySparseMorphMaterial";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";

/**
 * Return the stage's cached double-sided view-space normal material matching a
 * mesh's vertex deformation patches (formation cycle, dual-quaternion or
 * eight-slot skinning, and CSR sparse GPU morph targets).
 *
 * Plain meshes reuse `stage.normal`. Patched variants are allocated once per
 * `(cycle, dual, eight, sparse)` key and disposed in
 * {@link disposeFilmIndirectStage} so the occlusion prepass never recompiles
 * shaders or leaks materials across frames (#5149).
 */
export function resolveFilmOcclusionMaterial(
  stage: IFilmIndirectStage,
  cycle: IAutoMovieRenderFormationCycle | null,
  dual: boolean,
  eight: boolean,
  sparse: boolean,
): THREE.MeshNormalMaterial {
  if (cycle === null && !dual && !eight && !sparse) return stage.normal;
  let byMode: Map<string, THREE.MeshNormalMaterial> | undefined =
    stage.normalVariants.get(cycle);
  if (byMode === undefined) {
    byMode = new Map<string, THREE.MeshNormalMaterial>();
    stage.normalVariants.set(cycle, byMode);
  }
  const key: string = `${dual}:${eight}:${sparse}`;
  const cached: THREE.MeshNormalMaterial | undefined = byMode.get(key);
  if (cached !== undefined) return cached;
  const material: THREE.MeshNormalMaterial = new THREE.MeshNormalMaterial({
    side: THREE.DoubleSide,
  });
  if (cycle !== null) applyFormationCycleMaterial(material, cycle);
  if (eight) applyEightSlotSkinning(material, dual);
  else if (dual) applyDualQuaternionSkinning(material);
  if (sparse) applySparseMorphMaterial(material);
  byMode.set(key, material);
  return material;
}
