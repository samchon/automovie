import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderPopulationStats } from "../../scene/formation/IAutoMovieRenderPopulationStats";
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
  const sphere: THREE.Sphere = new THREE.Sphere();
  const scale: number = populationStretch(root.matrixWorld.elements);
  for (const chunk of chunks) {
    const { center, radius, exceptionRadius, padding, batches }: IPopulationChunk = chunk;
    // Culling follows the Float32 translations in the instance matrices.
    // Every origin is within reach of the double-precision centre. Its
    // distance from zero bounds relative error, with one subnormal step
    // covering the three half-step errors near zero.
    const reach: number = Math.max(radius, exceptionRadius);
    const spread: number = reach + (center.manhattanLength() + reach) * INSTANCE_PRECISION.relative +
      INSTANCE_PRECISION.subnormal;
    sphere.center.copy(center).applyMatrix4(root.matrixWorld);
    sphere.radius = (spread + padding) * scale;
    const shown: boolean = frustum.intersectsSphere(sphere);
    const measureChunk:
      | ((radius: number) => ReturnType<typeof view>)
      | undefined = shown ? view.at(sphere.center, spread * scale) : undefined;
    for (const batch of batches) {
      const drawn: number = batch.count - batch.removed;
      stats.removed += batch.removed;
      // The one member of an ordered batch is sorted by the centre of what it shows.
      if (!batch.ordered)
        for (const mesh of batch.tiers.values())
          boundPopulationMesh(mesh, chunk, spread, batch.mirrored);
      if (!shown) {
        for (const mesh of batch.tiers.values()) mesh.visible = false;
        stats.culled += drawn;
        continue;
      }
      const { tier: selected }: IAutoMovieCompiledFormationLod =
        AutoMovieGeometryPopulationFormation.selectFormationLod({
          lod: batch.lod,
          ...measureChunk!(batch.projectionRadius * scale),
          previous: batch.selected,
        }).lod;
      batch.selected = selected;
      for (const [tier, mesh] of batch.tiers) {
        mesh.visible = tier === selected;
        if (mesh.visible && batch.ordered && drawn !== 0)
          updateFormationSortCenter(mesh, batch);
      }
      stats.visible[selected]! += drawn;
    }
  }
}
