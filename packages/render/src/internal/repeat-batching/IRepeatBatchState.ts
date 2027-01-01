import type * as THREE from "three";

/**
 * Per-batch dirty-slot upload state for a pooled `THREE.InstancedMesh` in
 * `drawWithRepeats`.
 */
export interface IRepeatBatchState {
  /** Whether the active slots of `batch.instanceMatrix` have been populated once. */
  initialized: boolean;

  /** Whether an unconsumed full-buffer upload (`updateRanges === []`) is pending. */
  pendingFull: boolean;

  /** Half-open envelope of partial changes awaiting upload, empty when end is zero. */
  first: number;
  end: number;

  /** Geometry, active count and mirror flag that `batch.boundingSphere` covers. */
  geometry: THREE.BufferGeometry | null;
  count: number;
  mirrored: boolean;

  /**
   * Per-slot dirty flags (`1` = modified since the last consumed upload, `0` =
   * clean on the GPU), length equal to `batch.instanceMatrix.count`.
   */
  readonly dirty: Uint8Array;
}
