import type * as THREE from "three";

/**
 * Caller-owned reusable scratch workspace for {@link computeSkinPoseEnvelope},
 * stored on {@link ISkinPose} so culling-bound evaluation holds zero hidden
 * module-level state.
 */
export interface ISkinEnvelopeWorkspace {
  /** Distinct dual-quaternion rotation offsets checked for pairwise alignment. */
  rotations: Uint32Array;
  /** Per-weighted-joint X coordinates of the transformed rest sphere center. */
  imageX: Float64Array;
  /** Per-weighted-joint Y coordinates of the transformed rest sphere center. */
  imageY: Float64Array;
  /** Per-weighted-joint Z coordinates of the transformed rest sphere center. */
  imageZ: Float64Array;
  /** Maximum pairwise image distance from each weighted joint. */
  reaches: Float64Array;
  /** Scratch point used only when reading non-packed buffer attributes. */
  readonly point: THREE.Vector3;
  /** Scratch AABB used only when reading non-packed buffer attributes. */
  readonly box: THREE.Box3;
}
