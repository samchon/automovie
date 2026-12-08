import type * as THREE from "three";

import type { ICollisionTopology } from "./ICollisionTopology";

/**
 * Immutable rigid topology and world-matrix snapshot attached to a rigid
 * collision part surface for OBB early rejection and static-pair reuse.
 */
export interface IRigidSurfaceSnapshot {
  readonly topology: ICollisionTopology;
  readonly world: THREE.Matrix4;
}
