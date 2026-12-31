import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";

/**
 * The farthest that a point of a box lies from itself under two frames, metres.
 *
 * The way between is an affine function of the point and its length is convex, so it is greatest
 * at a corner.
 *
 * @param extent Least and greatest corner in the frame.
 */
export function measureGapShift(
  extent: ArrayLike<number>,
  one: ArrayLike<number>,
  other: ArrayLike<number>,
): number {
  let greatest: number = 0;
  for (let corner: number = 0; corner < 8; ++corner) {
    const x: number = component(corner, 0);
    const y: number = component(corner, 1);
    const z: number = component(corner, 2);
    greatest = Math.max(greatest, upperHypot3(x, y, z));
  }
  return greatest;

  function component(corner: number, axis: number): number {
    let way: number = other[9 + axis]! - one[9 + axis]!;
    let scale: number = Math.abs(way);
    let changed: boolean = way !== 0;
    for (let from = 0; from < 3; ++from) {
      const delta: number = other[3 * from + axis]! - one[3 * from + axis]!;
      const coordinate: number = extent[(corner & (1 << from)) === 0 ? from : from + 3]!;
      if (delta === 0 || coordinate === 0) continue;
      changed = true;
      const product: number = delta * coordinate;
      scale += Math.abs(product);
      // Overflow in a coefficient or product cannot justify any exclusion.
      if (scale === Infinity) return Infinity;
      way += product;
    }
    // One subtraction, one product and up to three additions per term.
    // Retain an absolute allowance even when a product underflows to zero.
    return changed ? upperSum(Math.abs(way), 8 * (Number.EPSILON * scale + Number.MIN_VALUE)) : 0;
  }
}
