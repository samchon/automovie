import type * as THREE from "three";

/**
 * Per-mesh reusable scratch buffers for single-vertex skin queries and raycast
 * prefiltering on {@link PosedSkinnedMesh}.
 */
export interface ISkinQueryWorkspace {
  readonly index: THREE.Vector4;
  readonly weight: THREE.Vector4;
  readonly inverseBind: THREE.Matrix4;
  readonly joints4: Float64Array;
  readonly stretch4: Float64Array;
  readonly joints8: Float64Array;
  readonly stretch8: Float64Array;
  readonly ids8: Int32Array;
  readonly weights8: Float64Array;
  readonly result: Float64Array;
  readonly sphere: THREE.Sphere;
}
