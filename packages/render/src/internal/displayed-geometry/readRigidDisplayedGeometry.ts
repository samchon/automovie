import type * as THREE from "three";

import { readCollisionTopology } from "../collision-inspection/readCollisionTopology";
import type { IRigidGeometry } from "./IRigidGeometry";
import { readDisplayedBox } from "./readDisplayedBox";

/**
 * Read the rigid geometry's local box proof and drawn topology together.
 * The calling collision reader keeps each reading for its own placed instant;
 * the placement and appearance still belong to each sampled mesh.
 */
export function readRigidDisplayedGeometry(
  geometry: THREE.BufferGeometry,
): IRigidGeometry {
  return {
    topology: readCollisionTopology(geometry),
    localBox: readDisplayedBox(geometry),
  };
}
