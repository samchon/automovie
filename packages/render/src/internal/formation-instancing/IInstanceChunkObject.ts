import type * as THREE from "three";

import type { IInstancePrototypeChunkObject } from "./IInstancePrototypeChunkObject";

/**
 * One compiled chunk and its persistent prototype visibility state.
 */
export interface IInstanceChunkObject {
  /** Slot centroid relative to the set anchor. */
  center: THREE.Vector3;

  /** Slot bounds enlarged by the largest scaled prototype estimate, in metres. */
  radius: number;

  /** Admitted slots across the chunk's drawn prototypes. */
  count: number;

  /**
   * Chunk-owned tier meshes and selection state, updated in the existing order.
   */
  prototypes: IInstancePrototypeChunkObject[];
}
