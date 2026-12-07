import * as THREE from "three";

import type { CollisionWitnessOutcome } from "./CollisionWitnessOutcome";

/**
 * A witness outcome with a plain point.
 */
export function witness(
  point: THREE.Vector3,
  separation: number,
): CollisionWitnessOutcome {
  return {
    success: true,
    type: "witness",
    point: { x: point.x, y: point.y, z: point.z },
    separation,
  };
}
