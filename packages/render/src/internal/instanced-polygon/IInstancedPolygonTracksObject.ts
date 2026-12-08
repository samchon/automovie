import type * as THREE from "three";

import type { IInstancedPolygonTracksStats } from "./IInstancedPolygonTracksStats";
import type { IInstancedTrackPagingPlan } from "./IInstancedTrackPagingPlan";
import type { IInstancedTrackUniforms } from "./IInstancedTrackUniforms";

/**
 * Live GPU-sampled instanced polygon crowd object and its resource lifetime.
 */
export interface IInstancedPolygonTracksObject {
  /** Root group containing the single `InstancedMesh` or `BatchedMesh`. */
  readonly object: THREE.Group;

  /** The underlying instanced or batched mesh issuing 1 draw call per frame. */
  readonly mesh: THREE.InstancedMesh | THREE.BatchedMesh;

  /** Shared GPU uniforms updated once per frame with 0 per-actor CPU writes. */
  readonly uniforms: IInstancedTrackUniforms;

  /** Prepared time-window paging plan and byte budgets. */
  readonly paging: IInstancedTrackPagingPlan;

  /** Observable draw-call, paging and CPU-write counters. */
  readonly stats: IInstancedPolygonTracksStats;

  /**
   * Advance the entire cohort to `seconds` by updating the scalar time uniform
   * (and binding the matching prepared page when crossing a page boundary).
   */
  update(seconds: number, sampleIndex?: number): void;

  /** Dispose every owned geometry, material, texture and mesh once. */
  dispose(): void;
}
