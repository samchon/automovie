import { Box3, Plane, Vector3 } from "three";

/**
 * Signed distance from the plane to the box corner furthest inside it.
 */
export function innermost(box: Box3, plane: Plane): number {
  const { x, y, z }: Vector3 = plane.normal;
  return (
    x * (x >= 0 ? box.max.x : box.min.x) +
    y * (y >= 0 ? box.max.y : box.min.y) +
    z * (z >= 0 ? box.max.z : box.min.z) +
    plane.constant
  );
}
