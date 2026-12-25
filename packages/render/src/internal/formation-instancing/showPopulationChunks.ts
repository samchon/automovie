import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderPopulationStats } from "../../scene/formation/IAutoMovieRenderPopulationStats";
import type { IPopulationChunk } from "./IPopulationChunk";
import type { preparePopulationView } from "./preparePopulationView";

/**
 * Show the batches of the chunks that the picture can hold, each at the level of
 * detail of its size, and count them.
 *
 * @param padding How far a member reaches from its place, metres.
 */
export function showPopulationChunks(
  root: THREE.Group,
  chunks: readonly IPopulationChunk[],
  padding: number,
  frustum: THREE.Frustum,
  view: ReturnType<typeof preparePopulationView>,
  stats: IAutoMovieRenderPopulationStats,
): void {
  const sphere: THREE.Sphere = new THREE.Sphere();
  for (const { center, radius, exceptionRadius, batches } of chunks) {
    const spread: number = Math.max(radius, exceptionRadius);
    sphere.center.copy(center).applyMatrix4(root.matrixWorld);
    sphere.radius = spread + padding;
    const shown: boolean = frustum.intersectsSphere(sphere);
    for (const batch of batches) {
      const drawn: number = batch.count - batch.removed;
      stats.removed += batch.removed;
      if (!shown) {
        for (const mesh of batch.tiers.values()) mesh.visible = false;
        stats.culled += drawn;
        continue;
      }
      const { tier: selected }: IAutoMovieCompiledFormationLod =
        AutoMovieGeometryPopulationFormation.selectFormationLod({
          lod: batch.lod,
          ...view(sphere.center, batch.projectionRadius, spread),
          previous: batch.selected,
        }).lod;
      batch.selected = selected;
      for (const [tier, mesh] of batch.tiers) mesh.visible = tier === selected;
      stats.visible[selected]! += drawn;
    }
  }
}
