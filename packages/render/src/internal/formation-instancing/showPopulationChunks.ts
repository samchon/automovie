import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderPopulationStats } from "../../scene/formation/IAutoMovieRenderPopulationStats";
import type { IPopulationChunk } from "./IPopulationChunk";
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
  const scale: number = stretch(root.matrixWorld.elements);
  for (const { center, radius, exceptionRadius, padding, batches } of chunks) {
    const spread: number = Math.max(radius, exceptionRadius);
    sphere.center.copy(center).applyMatrix4(root.matrixWorld);
    sphere.radius = (spread + padding) * scale;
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
          ...view(sphere.center, batch.projectionRadius * scale, spread * scale),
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

/**
 * The largest stretch squared is the largest eigenvalue of either Gram
 * matrix. Bound it by the smaller maximum absolute row sum. This stays
 * tight for an axis scale before or after a rotation, including a rotated
 * formation beneath a nonuniformly scaled parent.
 */
function stretch(e: readonly number[]): number {
  if (e[1] === 0 && e[2] === 0 && e[4] === 0 && e[6] === 0 && e[8] === 0 && e[9] === 0)
    return Math.max(Math.abs(e[0]!), Math.abs(e[5]!), Math.abs(e[10]!));
  const size: number = Math.max(
    Math.abs(e[0]!), Math.abs(e[1]!), Math.abs(e[2]!),
    Math.abs(e[4]!), Math.abs(e[5]!), Math.abs(e[6]!),
    Math.abs(e[8]!), Math.abs(e[9]!), Math.abs(e[10]!),
  );
  if (size === 0) return 0;
  function bound(step: number, stride: number): number {
    function dot(i: number, j: number): number {
      return Math.abs(
        (e[i]! / size) * (e[j]! / size) +
        (e[i + step]! / size) * (e[j + step]! / size) +
        (e[i + 2 * step]! / size) * (e[j + 2 * step]! / size),
      );
    }
    const xy: number = dot(0, stride);
    const xz: number = dot(0, 2 * stride);
    const yz: number = dot(stride, 2 * stride);
    return Math.max(
      dot(0, 0) + xy + xz,
      dot(stride, stride) + xy + yz,
      dot(2 * stride, 2 * stride) + xz + yz,
    );
  }
  return size * Math.sqrt(Math.min(bound(1, 4), bound(4, 1)));
}
