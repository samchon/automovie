import * as THREE from "three";

/**
 * Pose error plus the single-precision allowance at these coordinates.
 */
export function tolerance(error: number, ...points: THREE.Vector3[]): number {
  let scale: number = 1;
  for (const point of points)
    scale = Math.max(
      scale,
      Math.abs(point.x),
      Math.abs(point.y),
      Math.abs(point.z),
    );
  return error + 32 * 2 ** -23 * scale;
}
