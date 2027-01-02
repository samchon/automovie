import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderPopulationStats } from "../../scene/formation/IAutoMovieRenderPopulationStats";
import { classifyFrustumSphere } from "../visibility/classifyFrustumSphere";
import { INSTANCE_PRECISION } from "./INSTANCE_PRECISION";
import type { IPopulationChunk } from "./IPopulationChunk";
import { boundPopulationMesh } from "./boundPopulationMesh";
import { populationStretch } from "./populationStretch";
import type { preparePopulationView } from "./preparePopulationView";
import { updateFormationSortCenter } from "./updateFormationSortCenter";

/**
 * Show the batches of the chunks that the picture can hold, each at the level of
 * detail of its size, and count them.
 */
export function showPopulationChunks(
  root: THREE.Group,
  chunks: readonly IPopulationChunk[],
  frustum: THREE.Frustum,
  view: ReturnType<typeof preparePopulationView>,
  stats: IAutoMovieRenderPopulationStats,
): void {
  const scale: number = populationStretch(root.matrixWorld.elements);
  const chunkSphere = new THREE.Sphere();
  for (const chunk of chunks) {
    const { center, radius, exceptionRadius, padding, batches }: IPopulationChunk = chunk;
    // Culling follows the Float32 translations in the instance matrices.
    // Every origin is within reach of the double-precision centre. Its
    // distance from zero bounds relative error, with one subnormal step
    // covering the three half-step errors near zero.
    const reach: number = Math.max(radius, exceptionRadius);
    const spread: number = reach + (center.manhattanLength() + reach) * INSTANCE_PRECISION.relative +
      INSTANCE_PRECISION.subnormal;
    // Only the beauty decision is consumed here. Shadow participation is
    // resolved per batch below, independently of the camera frustum.
    chunkSphere.center.copy(center).applyMatrix4(root.matrixWorld);
    chunkSphere.radius = (spread + padding) * scale;
    const shown = classifyFrustumSphere(frustum, chunkSphere) !== false;
    let measureChunk: ReturnType<typeof view.at> | undefined;
    for (const batch of batches) {
      const drawn: number = batch.count - batch.removed;
      stats.removed += batch.removed;
      // The one member of an ordered batch is sorted by the centre of what it shows.
      if (!batch.ordered)
        for (const mesh of batch.tiers.values())
          boundPopulationMesh(mesh, chunk, spread, batch.mirrored);
      if (!shown) {
        // Off-camera chunks must never vanish from Three's WebGLShadowMap when
        // they cast shadows (WebGLShadowMap skips objects with visible === false).
        // Keeping one deterministic tier visible with frustumCulled = true lets
        // the main camera cull it via its tight boundingSphere while shadow maps
        // still render its shadow into the view.
        let keptShadow = false;
        batch.selected = null;
        for (const mesh of batch.tiers.values()) {
          if (!keptShadow && mesh.castShadow) {
            keptShadow = true;
            mesh.frustumCulled = true;
            mesh.visible = true;
          } else {
            mesh.frustumCulled = false;
            mesh.visible = false;
          }
        }
        stats.culled += drawn;
        continue;
      }
      // Stateless deterministic tier selection from the current view alone so
      // A/B/A camera permutations, reverse/random seeks, tiled crops and
      // isolated delivery always match a fresh population (#8761).
      let selected: IAutoMovieCompiledFormationLod["tier"];
      if (batch.lod.length === 1) selected = batch.lod[0]!.tier;
      else {
        measureChunk ??= view.at(chunkSphere.center, spread * scale);
        selected = AutoMovieGeometryPopulationFormation.selectFormationLod({
          lod: batch.lod,
          ...measureChunk(batch.projectionRadius * scale),
          previous: null,
        }).lod.tier;
      }
      const activeTier: IAutoMovieCompiledFormationLod["tier"] | undefined =
        batch.tiers.has(selected) ? selected : batch.tiers.keys().next().value;
      batch.selected = activeTier ?? null;
      for (const [tier, mesh] of batch.tiers) {
        mesh.frustumCulled = false;
        mesh.visible = tier === activeTier;
        if (mesh.visible && batch.ordered && drawn !== 0)
          updateFormationSortCenter(mesh, batch);
      }
      if (activeTier !== undefined) stats.visible[activeTier]! += drawn;
    }
  }
}
