import type * as THREE from "three";

import type { IRigidGeometry } from "../displayed-geometry/IRigidGeometry";

/**
 * Rigid geometry readings one collision reader keeps for its own lifetime.
 *
 * A reader serves one placed instant, during which no drawn buffer changes,
 * so a geometry shared by several meshes or batches is proven once.
 */
export interface ICollisionGeometryReadings {
  /** Local box proof of each rigid instanced geometry, null when none holds. */
  readonly boxes: Map<THREE.BufferGeometry, THREE.Box3 | null>;

  /** Local box proof and drawn topology of each rigid mesh's geometry. */
  readonly rigid: Map<THREE.BufferGeometry, IRigidGeometry>;
}
