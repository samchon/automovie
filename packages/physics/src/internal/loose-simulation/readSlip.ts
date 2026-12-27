import type { ILooseSpot } from "./ILooseSpot";
import { squared } from "./squared";

/**
 * Read how far a layer has slid at a place, from what its points kept.
 *
 * The points of a layer move while it is pressed in, so none of them is found again. The slip
 * between them is their mean, and a nearer one counts by the square of its nearness. Where one
 * stood its own slip comes out.
 *
 * @param spots The kept points, whose `foot` is their place in the second solid.
 * @param place The place in the second solid.
 * @reference Shepard, A two-dimensional interpolation function for irregularly-spaced data,
 *   Proceedings of the 23rd ACM national conference, 1968.
 */
export function readSlip(
  spots: readonly ILooseSpot[],
  place: readonly [number, number, number],
): readonly [number, number, number] {
  const sum: [number, number, number] = [0, 0, 0];
  let whole: number = 0;
  for (const { slip, foot } of spots) {
    const square: number = squared(place[0] - foot[0]) +
      squared(place[1] - foot[1]) +
      squared(place[2] - foot[2]);
    if (square === 0) return slip;
    whole += 1 / square;
    for (let axis: number = 0; axis < 3; ++axis)
      sum[axis] += slip[axis] / square;
  }
  return whole > 0 ? [sum[0] / whole, sum[1] / whole, sum[2] / whole] : sum;
}
