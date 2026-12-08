import type * as THREE from "three";

/** Uniform cells shared across every material drawing one instanced track batch. */
export interface IInstancedTrackUniforms {
  /** Active page RGBA32F `DataTexture` storing `[tx, ty, tz, a]` and `[qx, qy, qz, qw]` per row. */
  readonly automovieTrackTexture: { value: THREE.DataTexture };

  /** Active film second driven once per frame for every actor in the batch. */
  readonly automovieTrackTime: { value: number };

  /** First frame index stored in the active page texture. */
  readonly automovieTrackPageStart: { value: number };

  /** Last frame index stored in the active page texture. */
  readonly automovieTrackPageEnd: { value: number };

  /** Sub-frame sample index within each frame (`0` for standard frame playback). */
  readonly automovieTrackSample: { value: number };

  /** Per-batch instance metadata texture for `THREE.BatchedMesh` cohorts, or null for `InstancedMesh`. */
  readonly automovieBatchTrackMeta?: { value: THREE.DataTexture };
}
