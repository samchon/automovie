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
  const min: THREE.Vector3 = new THREE.Vector3(
    bounds.min.x,
    bounds.min.y,
    bounds.min.z,
  );
  const max: THREE.Vector3 = new THREE.Vector3(
    bounds.max.x,
    bounds.max.y,
    bounds.max.z,
  );
  return new THREE.Sphere(
    min.clone().add(max).multiplyScalar(0.5),
    min.distanceTo(max) / 2,
  );
}
