import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { applyMaskCoverage } from "../material-textures/applyMaskCoverage";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { identifyVertexDeformations } from "../vertex-deformation/identifyVertexDeformations";
import { installVertexDeformations } from "../vertex-deformation/installVertexDeformations";
import type { FilmMaskSlots } from "./FilmMaskSlots";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";

/**
 * Return the stage's cached double-sided view-space normal material with a
 * mesh's bound vertex deformations.
 *
 * Plain meshes reuse `stage.normal`. Give each mask a separate binding within
 * this draw. A later layer can reuse the same layout and slot because the
 * renderer has submitted the earlier draw and all mask bindings are refreshed.
 */
export function resolveFilmOcclusionMaterial(
  stage: IFilmIndirectStage,
  deformations: readonly IVertexDeformation[],
  source: THREE.Material,
  masks: FilmMaskSlots,
): THREE.MeshNormalMaterial {
  const mask: THREE.MeshStandardMaterial | undefined =
    source.alphaTest > 0 ? source as THREE.MeshStandardMaterial : undefined;
  if (deformations.length === 0 && mask === undefined) return stage.normal;
  let key: string = identifyVertexDeformations(deformations, stage.deformationIds);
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
    slots = masks.get(key);
    if (slots === undefined) {
      slots = new Map();
      masks.set(key, slots);
    }
    const bound: THREE.MeshNormalMaterial | undefined = slots.get(mask);
    if (bound !== undefined) return bound;
    key += `:${slots.size}`;
  }
  const cached: THREE.MeshNormalMaterial | undefined =
    stage.normalVariants.get(key);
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
  installVertexDeformations(material, deformations);
  stage.normalVariants.set(key, material);
  return material;
}
