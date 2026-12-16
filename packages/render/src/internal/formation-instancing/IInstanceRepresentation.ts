import type * as THREE from "three";

import type { IRigidPartRanges } from "./IRigidPartRanges";

/**
 * One flattened prototype tier ready to be cloned into a chunk batch.
 */
export interface IInstanceRepresentation {
  /** Proven source IDs in the merged draw's corner intervals, when unambiguous. */
  readonly parts?: IRigidPartRanges;

  /**
   * Flattened rest geometry cloned separately for each chunk batch.
   */
  geometry: THREE.BufferGeometry;

  /**
   * Owned instance-only materials shared by the prototype's chunk meshes.
   */
  materials: THREE.Material[];
}
