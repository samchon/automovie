import { Box3, Plane } from "three";

/**
 * Tests the most inward corner with slack scaled to distance arithmetic.
 */
export function outsidePlane(box: Box3, plane: Plane): boolean {
  const { x, y, z } = plane.normal;
  const xx: number = x * (x >= 0 ? box.max.x : box.min.x);
  const yy: number = y * (y >= 0 ? box.max.y : box.min.y);
  const zz: number = z * (z >= 0 ? box.max.z : box.min.z);
  const tolerance: number =
    32 *
    Number.EPSILON *
    (1 + Math.abs(xx) + Math.abs(yy) + Math.abs(zz) + Math.abs(plane.constant));
  return xx + yy + zz + plane.constant < -tolerance;
}
