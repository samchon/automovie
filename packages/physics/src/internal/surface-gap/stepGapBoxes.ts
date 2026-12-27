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
export function stepGapBoxes(a: IGapTurn, b: IGapTurn, share: number, least: number): number {
  const axesA: Float64Array = turnGapAxes(a, share);
  const axesB: Float64Array = turnGapAxes(b, share);
  const middle: Float64Array = a.start.map(
    (start: number, i: number): number =>
      b.start[i]! + b.way[i]! * share - (start + a.way[i]! * share),
  );
  let longest: number = 0;

  /** @returns Whether this direction parts them to the end. */
  function test(x: number, y: number, z: number): boolean {
    const length: number = Math.sqrt(x * x + y * y + z * z);
    if (length === 0) return false;
    const between: number = (x * middle[0]! + y * middle[1]! + z * middle[2]!) / length;
    const side: number = (between < 0 ? -1 : 1) / length;
    const nx: number = side * x;
    const ny: number = side * y;
    const nz: number = side * z;
    const gap: number =
      Math.abs(between) - reach(a, axesA, nx, ny, nz) - reach(b, axesB, nx, ny, nz) - least;
    if (gap <= 0) return false;
    const closing: number =
      (a.way[0]! - b.way[0]!) * nx +
      (a.way[1]! - b.way[1]!) * ny +
      (a.way[2]! - b.way[2]!) * nz +
      swing(a, nx, ny, nz) +
      swing(b, nx, ny, nz);
    if (closing * (1 - share) <= gap) return true;
    longest = Math.max(longest, gap / closing);
    return false;
  }

  for (const axes of [axesA, axesB])
    for (let at: number = 0; at < 9; at += 3)
      if (test(axes[at]!, axes[at + 1]!, axes[at + 2]!)) return Infinity;
  if (test(middle[0]!, middle[1]!, middle[2]!)) return Infinity;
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
  return angle * radius * Math.sqrt(u * u + v * v + w * w);
}
