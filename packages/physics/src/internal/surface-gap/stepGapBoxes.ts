import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IGapTurn } from "./IGapTurn";
import { turnGapAxes } from "./turnGapAxes";

/**
 * How long two turning boxes stay apart from a moment on, as a share of the whole time.
 *
 * Along each direction that may part two boxes, the gap closes no faster than their middles come
 * together along it and their turns carry the corners that way. Fifteen directions decide for
 * boxes, and the line between the middles often tells more early.
 *
 * @reference B. Mirtich, "Impulse-based dynamic simulation of rigid body systems", 1996, the
 *   greatest speed of a turning body along a direction
 * @reference C. Ericson, "Real-Time Collision Detection", 2005, section 4.4.1, the fifteen axes
 *
 * @param share The moment, from 0 to 1.
 * @param least Metres that they have to keep.
 * @returns The share, 0 where no direction parts them, or `Infinity` where they stay apart to
 *   the end.
 */
export function stepGapBoxes(
  a: IGapTurn,
  b: IGapTurn,
  share: number,
  least: number,
  frameA: Float64Array,
  frameB: Float64Array,
): number {
  const axesA: Float64Array = turnGapAxes(a, share, frameA);
  const axesB: Float64Array = turnGapAxes(b, share, frameB);
  // Subtract the common motion before interpolation. Bound the products,
  // sums and normalization in each projection by their absolute inputs.
  let scale: number = a.radius + b.radius;
  // The last three entries of the first frame are free until the surface walk.
  for (let i = 0; i < 3; ++i) {
    const offset: number = b.start[i]! - a.start[i]!;
    const travel: number = b.way[i]! - a.way[i]!;
    scale += Math.abs(offset) + Math.abs(travel);
    frameA[9 + i] = offset + travel * share;
  }
  if (scale === Infinity) return 0;
  // Each axis uses three products per dot, three dots per support,
  // and two supports. Allow for the relative centres and closing rate too.
  const error: number = 64 * (Number.EPSILON * scale + Number.MIN_VALUE);
  let longest: number = 0;

  /** @returns Whether this direction parts them to the end. */
  function test(x: number, y: number, z: number): boolean {
    const length: number = upperHypot3(x, y, z);
    if (length === 0 || length === Infinity) return false;
    const dx: number = x / length, dy: number = y / length, dz: number = z / length;
    const between: number = dx * frameA[9]! + dy * frameA[10]! + dz * frameA[11]!;
    const nx: number = between < 0 ? -dx : dx;
    const ny: number = between < 0 ? -dy : dy;
    const nz: number = between < 0 ? -dz : dz;
    const gap: number = lowerSum(
      lowerSum(Math.abs(between), -upperSum(reach(a, axesA, nx, ny, nz), reach(b, axesB, nx, ny, nz))),
      -upperSum(least, error),
    );
    if (gap <= 0) return false;
    const closing: number =
      (a.way[0]! - b.way[0]!) * nx +
      (a.way[1]! - b.way[1]!) * ny +
      (a.way[2]! - b.way[2]!) * nz +
      swing(a, nx, ny, nz) +
      swing(b, nx, ny, nz) + error;
    if (closing <= 0 || upperProduct(closing, upperSum(1, -share)) < gap) return true;
    const step: number = gap / closing;
    if (step > 0) longest = Math.max(longest, AutoMovieGeometryMath.adjacentFloat64(step, false));
    return false;
  }

  for (const axes of [axesA, axesB])
    for (let at: number = 0; at < 9; at += 3)
      if (test(axes[at]!, axes[at + 1]!, axes[at + 2]!)) return Infinity;
  if (test(frameA[9]!, frameA[10]!, frameA[11]!)) return Infinity;
  for (let i: number = 0; i < 9; i += 3)
    for (let j: number = 0; j < 9; j += 3)
      if (
        test(
          axesA[i + 1]! * axesB[j + 2]! - axesA[i + 2]! * axesB[j + 1]!,
          axesA[i + 2]! * axesB[j]! - axesA[i]! * axesB[j + 2]!,
          axesA[i]! * axesB[j + 1]! - axesA[i + 1]! * axesB[j]!,
        )
      )
        return Infinity;
  return longest;
}

/** How far a box reaches from its middle along a unit direction. */
function reach({ half }: IGapTurn, axes: Float64Array, x: number, y: number, z: number): number {
  let sum: number = 0;
  for (let i: number = 0; i < 3; ++i)
    sum += half[i]! * Math.abs(x * axes[3 * i]! + y * axes[3 * i + 1]! + z * axes[3 * i + 2]!);
  return sum;
}

/** How far the turn may carry a point along a unit direction in the whole time. */
function swing({ pole, angle, radius }: IGapTurn, x: number, y: number, z: number): number {
  const u: number = pole[1]! * z - pole[2]! * y;
  const v: number = pole[2]! * x - pole[0]! * z;
  const w: number = pole[0]! * y - pole[1]! * x;
  return upperProduct(upperProduct(angle, radius), upperHypot3(u, v, w));
}
