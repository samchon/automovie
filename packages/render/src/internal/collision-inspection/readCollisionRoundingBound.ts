import type * as THREE from "three";

/**
 * Bound the rounding in the distance between points of placed surfaces, in
 * metres.
 *
 * A drawn coordinate is `m0 x + m1 y + m2 z + m3`, computed in 32 bits from
 * stored values. Storing a position and storing a matrix entry cost one
 * roundoff `u = 2^-24` each, and a sum of four products costs four more, so one
 * coordinate is wrong by at most `6 u S`, with `S = |m0 x| + |m1 y| + |m2 z| +
 * |m3|`. A point has three coordinates, which gives `sqrt(3)` times that, and a
 * distance has two points. Below the bound two surfaces cannot be told from
 * touching ones, and the bound scales with the scene.
 *
 * @param placed Local box and world transform of every surface compared.
 * @reference N. J. Higham, Accuracy and Stability of Numerical Algorithms,
 *   2nd ed., SIAM 2002, section 3.1: the forward error of a sum of products.
 */
export function readCollisionRoundingBound(
  placed: readonly (readonly [bounds: THREE.Box3, world: THREE.Matrix4])[],
): number {
  let largest: number = 0;
  for (const [bounds, world] of placed) {
    const e: readonly number[] = world.elements;
    const x: number = Math.max(Math.abs(bounds.min.x), Math.abs(bounds.max.x));
    const y: number = Math.max(Math.abs(bounds.min.y), Math.abs(bounds.max.y));
    const z: number = Math.max(Math.abs(bounds.min.z), Math.abs(bounds.max.z));
    for (let row: number = 0; row < 3; ++row) {
      const sum: number =
        Math.abs(e[row]!) * x +
        Math.abs(e[row + 4]!) * y +
        Math.abs(e[row + 8]!) * z +
        Math.abs(e[row + 12]!);
      if (sum > largest) largest = sum;
    }
  }
  return 2 * Math.sqrt(3) * OPERATIONS * UNIT_ROUNDOFF * largest;
}

/** Roundings in one drawn coordinate: two of storage, four of the sum. */
const OPERATIONS: number = 6;

/** Largest relative error of rounding to the 32-bit format. */
const UNIT_ROUNDOFF: number = 2 ** -24;
