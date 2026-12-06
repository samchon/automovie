import { Plane } from "three";

/**
 * The same plane facing the other way.
 */
export function flipCameraPlane(plane: Plane): Plane {
  return plane.clone().negate();
}
