import { Box3, Plane } from "three";

/**
 * Signed distance from the plane to the box corner deepest against its normal.
 */
export function leastDistance(box: Box3, plane: Plane): number {
  const { x, y, z } = plane.normal;
  return (
    x * (x >= 0 ? box.min.x : box.max.x) +
    y * (y >= 0 ? box.min.y : box.max.y) +
    z * (z >= 0 ? box.min.z : box.max.z) +
    plane.constant
  );
}
