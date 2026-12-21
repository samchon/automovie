import type * as THREE from "three";

/**
 * Per-instance reusable matrix cache for {@link writeRestBoneInverses} so
 * steady-state `applyShape` slider frames recompute rest worlds and inverse
 * binds in place with zero `Matrix4` or `Map` allocations (#5154).
 */
export interface IRestBoneInversesWorkspace {
  /** Monotonic evaluation stamp distinguishing fresh entries from prior calls. */
  stamp: number;

  /** Cached rest world matrix and last-written stamp per rig object. */
  readonly entries: Map<
    THREE.Object3D,
    { readonly matrix: THREE.Matrix4; stamp: number }
  >;

  /** Optional reusable translation scratch vector. */
  readonly position?: THREE.Vector3;

  /** Optional reusable rotation scratch quaternion. */
  readonly rotation?: THREE.Quaternion;

  /** Optional reusable unit scale vector. */
  readonly unit?: THREE.Vector3;
}
