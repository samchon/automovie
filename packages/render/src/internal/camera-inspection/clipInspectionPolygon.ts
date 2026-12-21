import type { Plane, Vector3 } from "three";

/**
 * Clip the first `count` vertices of a convex polygon to the plane's inward
 * half-space. The plane itself is inside. Write to separate preallocated output
 * vectors and return the number of vertices written.
 */
export function clipInspectionPolygon(
  polygon: readonly Vector3[],
  count: number,
  plane: Plane,
  output: Vector3[],
): number {
  if (count === 0) return 0;
  let written: number = 0;
  const firstDist: number = plane.distanceToPoint(polygon[0]!);
  let a: number = firstDist;
  for (let k: number = 0; k < count; ++k) {
    const current: Vector3 = polygon[k]!;
    const nextIndex: number = k + 1 === count ? 0 : k + 1;
    const next: Vector3 = polygon[nextIndex]!;
    const b: number =
      nextIndex === 0 ? firstDist : plane.distanceToPoint(next);
    if (a >= 0) output[written++]!.copy(current);
    if (a >= 0 !== b >= 0)
      output[written++]!.lerpVectors(current, next, a / (a - b));
    a = b;
  }
  return written;
}
