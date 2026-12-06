import { Matrix4, Vector3 } from "three";

/**
 * Absolute area of the polygon's projection in normalized device units
 * (shoelace formula).
 */
export function projectedArea(
  polygon: readonly Vector3[],
  count: number,
  projection: Matrix4,
  scratch: Vector3[],
): number {
  for (let k: number = 0; k < count; ++k)
    scratch[k]!.copy(polygon[k]!).applyMatrix4(projection);
  let twice: number = 0;
  for (let k: number = 0; k < count; ++k) {
    const a: Vector3 = scratch[k]!;
    const b: Vector3 = scratch[(k + 1) % count]!;
    twice += a.x * b.y - b.x * a.y;
  }
  return Math.abs(twice) / 2;
}
