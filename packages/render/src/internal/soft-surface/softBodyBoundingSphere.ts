import type { IAutoMovieSoftBodySurface } from "@automovie/interface";
import * as THREE from "three";

/**
 * Bound the drawn panel from the Engine's extent, including a hidden cord.
 */
export function softBodyBoundingSphere(
  surface: IAutoMovieSoftBodySurface,
): THREE.Sphere {
  const bounds: IAutoMovieSoftBodySurface["bounds"] = surface.bounds;
  if (bounds === null) return new THREE.Sphere(new THREE.Vector3(), 0);
  const dx: number = bounds.max.x - bounds.min.x;
  const dy: number = bounds.max.y - bounds.min.y;
  const dz: number = bounds.max.z - bounds.min.z;
  return new THREE.Sphere(
    new THREE.Vector3(
      (bounds.min.x + bounds.max.x) * 0.5,
      (bounds.min.y + bounds.max.y) * 0.5,
      (bounds.min.z + bounds.max.z) * 0.5,
    ),
    Math.sqrt(dx * dx + dy * dy + dz * dz) / 2,
  );
}
