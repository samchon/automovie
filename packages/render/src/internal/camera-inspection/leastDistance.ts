import type { Box3, Plane } from "three";

import { boxCornerAlong } from "./boxCornerAlong";

/**
 * Signed distance from the plane to the box corner deepest against its normal.
 */
export function leastDistance(box: Box3, plane: Plane): number {
  return plane.distanceToPoint(boxCornerAlong(box, plane, "outward"));
}
