import type * as THREE from "three";

/**
 * One flattened prototype tier ready to be cloned into a chunk batch.
 */
export interface IInstanceRepresentation {
  /**
   * Flattened rest geometry cloned separately for each chunk batch.
   */
  geometry: THREE.BufferGeometry;

  /**
   * Owned instance-only materials shared by the prototype's chunk meshes.
   */
  materials: THREE.Material[];
}
