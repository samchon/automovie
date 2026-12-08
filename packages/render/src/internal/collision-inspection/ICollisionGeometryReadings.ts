import type * as THREE from "three";

import type { IRigidGeometry } from "../displayed-geometry/IRigidGeometry";
import type { ICachedRigidMesh } from "./ICachedRigidMesh";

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

  /** Optional version-validated rigid geometry reader shared across placements. */
  readonly readRigid?: (geometry: THREE.BufferGeometry) => IRigidGeometry;

  /** Optional version-validated local box reader shared across placements. */
  readonly readBox?: (geometry: THREE.BufferGeometry) => THREE.Box3 | null;

  /** Optional cross-frame cache for unchanged rigid meshes under unbounded budgets. */
  readonly rigidMeshes?: WeakMap<THREE.Mesh, ICachedRigidMesh>;
}
