import type * as THREE from "three";

/**
 * One instanced mesh's per-instance colors before a semantic mask painted
 * them, restored when the mask ends.
 */
export interface IInstanceColorSnapshot {
  /** Instanced mesh the mask painted. */
  mesh: THREE.InstancedMesh;

  /** Copy of the original colors, or null when the mesh had none. */
  values: Float32Array | null;

  /** Original color attribute, or null when the mesh had none. */
  attribute: THREE.InstancedBufferAttribute | null;
}
