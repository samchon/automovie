import type * as THREE from "three";

/** Exact binary64 value of `32 * 2^-23` (`2^-18`). */
const TOLERANCE_SCALE: number = 32 / 8_388_608;

/**
 * Pose error plus the single-precision allowance at these coordinates.
 */
export function tolerance(
  error: number,
  first?: THREE.Vector3,
  second?: THREE.Vector3,
  ...rest: THREE.Vector3[]
): number {
  let scale: number = 1;
  if (first !== undefined) {
    const ax: number = Math.abs(first.x);
    const ay: number = Math.abs(first.y);
    const az: number = Math.abs(first.z);
    if (ax > scale) scale = ax;
    if (ay > scale) scale = ay;
    if (az > scale) scale = az;
  }
  if (second !== undefined) {
    const ax: number = Math.abs(second.x);
    const ay: number = Math.abs(second.y);
    const az: number = Math.abs(second.z);
    if (ax > scale) scale = ax;
    if (ay > scale) scale = ay;
    if (az > scale) scale = az;
  }
  for (let i: number = 0; i < rest.length; ++i) {
    const point: THREE.Vector3 = rest[i]!;
    const ax: number = Math.abs(point.x);
    const ay: number = Math.abs(point.y);
    const az: number = Math.abs(point.z);
    if (ax > scale) scale = ax;
    if (ay > scale) scale = ay;
    if (az > scale) scale = az;
  }
  return error + TOLERANCE_SCALE * scale;
}
