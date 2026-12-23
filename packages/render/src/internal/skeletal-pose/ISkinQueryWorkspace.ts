import type * as THREE from "three";

/**
 * Per-mesh reusable scratch buffers for single-vertex skin queries and raycast
 * prefiltering on {@link PosedSkinnedMesh}. The joint buffers grow to the
 * widest vertex asked for.
 */
export interface ISkinQueryWorkspace {
  readonly inverseBind: THREE.Matrix4;

  /** The queried vertex's joints, `SKIN_JOINT_STRIDE` entries each. */
  joints: Float64Array;

  /** Their stretches, `SKIN_STRETCH_STRIDE` entries each. */
  stretch: Float64Array;

  /** Each joint's place in `joints`. */
  offsets: Int32Array;

  readonly result: Float64Array;
  readonly sphere: THREE.Sphere;
}
