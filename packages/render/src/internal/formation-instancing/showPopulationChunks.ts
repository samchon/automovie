import { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderPopulationStats } from "../../scene/formation/IAutoMovieRenderPopulationStats";
import { planConservativeVisibility } from "../visibility/planConservativeVisibility";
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
  const preparedChunks: {
    readonly chunk: IPopulationChunk;
    readonly spread: number;
    readonly sphere: THREE.Sphere;
    readonly castShadow: boolean;
  }[] = [];
  for (const chunk of chunks) {
    const { center, radius, exceptionRadius, padding, batches }: IPopulationChunk = chunk;
    // Culling follows the Float32 translations in the instance matrices.
    // Every origin is within reach of the double-precision centre. Its
    // distance from zero bounds relative error, with one subnormal step
    // covering the three half-step errors near zero.
    const reach: number = Math.max(radius, exceptionRadius);
    const spread: number = reach + (center.manhattanLength() + reach) * INSTANCE_PRECISION.relative +
      INSTANCE_PRECISION.subnormal;
    const chunkSphere: THREE.Sphere = new THREE.Sphere(
      center.clone().applyMatrix4(root.matrixWorld),
      (spread + padding) * scale,
    );
    let castShadow: boolean = false;
    for (const batch of batches) {
      for (const mesh of batch.tiers.values()) {
        if (mesh.castShadow) {
          castShadow = true;
          break;
        }
      }
      if (castShadow) break;
    }
    preparedChunks.push({ chunk, spread, sphere: chunkSphere, castShadow });
  }
  const visibilityPlan = planConservativeVisibility(
    frustum,
    "beauty",
    preparedChunks.map(({ sphere: chunkSphere, castShadow }, index) => ({
      id: `chunk:${index}`,
      bounds: chunkSphere,
      castShadow,
    })),
  );
  for (let index: number = 0; index < preparedChunks.length; ++index) {
    const { chunk, spread, sphere: chunkSphere } = preparedChunks[index]!;
    const { batches }: IPopulationChunk = chunk;
    const shown: boolean = visibilityPlan.decisions[index]!.beauty;
    const measureChunk:
      | ((radius: number) => ReturnType<typeof view>)
      | undefined = shown ? view.at(chunkSphere.center, spread * scale) : undefined;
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
        let shadowMesh: THREE.InstancedMesh | undefined;
        for (const mesh of batch.tiers.values()) {
          if (mesh.castShadow && shadowMesh === undefined) shadowMesh = mesh;
        }
        batch.selected = null;
        for (const mesh of batch.tiers.values()) {
          if (mesh === shadowMesh) {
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
      const { tier: selected }: IAutoMovieCompiledFormationLod =
        AutoMovieGeometryPopulationFormation.selectFormationLod({
          lod: batch.lod,
          ...measureChunk!(batch.projectionRadius * scale),
          previous: null,
        }).lod;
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
