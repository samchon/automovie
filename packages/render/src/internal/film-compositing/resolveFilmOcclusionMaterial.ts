import * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { applyFormationCycleMaterial } from "../formation-instancing/applyFormationCycleMaterial";
import type { ILeafFlutter } from "../leaf-flutter/ILeafFlutter";
import { applyLeafFlutterMaterial } from "../leaf-flutter/applyLeafFlutterMaterial";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { applyMaskCoverage } from "../material-textures/applyMaskCoverage";
import { applyDualQuaternionSkinning } from "../skeletal-pose/applyDualQuaternionSkinning";
import { applyEightSlotSkinning } from "../skeletal-pose/applyEightSlotSkinning";
import { applySparseMorphMaterial } from "../skeletal-pose/applySparseMorphMaterial";
import type { FilmMaskSlots } from "./FilmMaskSlots";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";

/**
 * Return the stage's cached double-sided view-space normal material matching a
 * mesh's vertex deformation patches (formation cycle, dual-quaternion or
 * eight-slot skinning, CSR sparse GPU morph targets and leaves turning in the
 * wind).
 *
 * Plain meshes reuse `stage.normal`. Give each mask a separate binding within
 * this draw. A later layer can reuse the same layout and slot because the
 * renderer has submitted the earlier draw and all mask bindings are refreshed.
 */
export function resolveFilmOcclusionMaterial(
  stage: IFilmIndirectStage,
  cycle: IAutoMovieRenderFormationCycle | null,
  dual: boolean,
  eight: boolean,
  sparse: boolean,
  source: THREE.Material,
  masks: FilmMaskSlots,
  leaves: ILeafFlutter | null = null,
): THREE.MeshNormalMaterial {
  const mask: THREE.MeshStandardMaterial | undefined =
    source.alphaTest > 0 ? source as THREE.MeshStandardMaterial : undefined;
  if (
    cycle === null &&
    !dual &&
    !eight &&
    !sparse &&
    leaves === null &&
    mask === undefined
  )
    return stage.normal;
  let byMode: Map<string, THREE.MeshNormalMaterial> | undefined =
    stage.normalVariants.get(cycle);
  if (byMode === undefined) {
    byMode = new Map<string, THREE.MeshNormalMaterial>();
    stage.normalVariants.set(cycle, byMode);
  }
  let leafSuffix: string = "";
  if (leaves !== null) {
    let leafId: number | undefined = stage.leafIds.get(leaves);
    if (leafId === undefined) {
      leafId = stage.leafIds.size + 1;
      stage.leafIds.set(leaves, leafId);
    }
    leafSuffix = `:leaves${leafId}`;
  }
  let key: string = `${dual}:${eight}:${sparse}${leafSuffix}`;
  let slots: Map<THREE.Material, THREE.MeshNormalMaterial> | undefined;
  if (mask !== undefined) {
    key +=
      `:${mask.map?.channel}:${mask.alphaMap?.channel}:${mask.vertexColors}`;
    if (
      mask.map !== null &&
      mask.map !== undefined &&
      "isVideoTexture" in mask.map
    )
      key += `:video:${mask.map.colorSpace}`;
    let layouts: Map<string, Map<THREE.Material, THREE.MeshNormalMaterial>> | undefined = masks.get(
      cycle,
    );
    if (layouts === undefined) {
      layouts = new Map();
      masks.set(cycle, layouts);
    }
    slots = layouts.get(key);
    if (slots === undefined) {
      slots = new Map();
      layouts.set(key, slots);
    }
    const bound: THREE.MeshNormalMaterial | undefined = slots.get(mask);
    if (bound !== undefined) return bound;
    key += `:${slots.size}`;
  }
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
  slots?.set(source, material);
  if (cached !== undefined) return cached;
  if (mask !== undefined)
    addRenderShaderPatch(material, {
      key: "automovie-normal-mask",
      apply: (shader: IAutoMovieRenderMaterialShaderSource): void => applyMaskCoverage(shader, "normal"),
    });
  if (cycle !== null) applyFormationCycleMaterial(material, cycle);
  if (leaves !== null) applyLeafFlutterMaterial(material, leaves);
  if (eight) applyEightSlotSkinning(material, dual);
  else if (dual) applyDualQuaternionSkinning(material);
  if (sparse) applySparseMorphMaterial(material);
  byMode.set(key, material);
  return material;
}
