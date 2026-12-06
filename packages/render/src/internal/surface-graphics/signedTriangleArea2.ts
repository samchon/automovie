import type * as THREE from "three";

/**
 * Twice the signed area of the XZ triangle `abc`, positive counter-clockwise.
 */
export function signedTriangleArea2(
  a: THREE.Vector2,
  b: THREE.Vector2,
  c: THREE.Vector2,
): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}
