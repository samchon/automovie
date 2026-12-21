import type * as THREE from "three";

import type { IInspectionFrameRay } from "./IInspectionFrameRay";
import { prepareFrameInspectionRay } from "./prepareFrameInspectionRay";

/**
 * The world ray a camera draws through one point of its frame, from the near
 * plane to the far plane.
 *
 * `x` and `y` are normalized device coordinates, -1 to 1 from the left and the
 * bottom. The near and far points are unprojected at the clip depths of the
 * camera's coordinate system and depth direction, so the ray covers exactly the
 * depths the frame draws, for perspective and orthographic cameras alike.
 * `depth` gives a point's distance along the camera's view axis, the quantity
 * the clip planes and the depth pass measure.
 *
 * The camera's world and projection matrices must be current. Returns null for
 * a singular projection, whose near and far points coincide.
 */
export function frameInspectionRay(
  camera: THREE.Camera,
  x: number,
  y: number,
): IInspectionFrameRay | null {
  return prepareFrameInspectionRay(camera).ray(x, y);
}
