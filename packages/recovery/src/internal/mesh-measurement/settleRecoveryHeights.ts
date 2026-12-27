import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Give heights that differ only by rounding one common value.
 *
 * The points of a level face of a turned object have equal heights, but the
 * turn, the direction and the sum of products each round them. A coordinate
 * carries at most the rounding of a turn (three products and two sums) and a
 * height that of its own products, sums and direction, together less than eight
 * units in the last place of the farthest point's distance.
 *
 * @param heights One height per point.
 * @param points The points the heights were measured from.
 */
export function settleRecoveryHeights(
  heights: readonly number[],
  points: readonly Readonly<AutoMovieVector3Tuple>[],
): number[] {
  let reach: number = 0;
  for (const p of points)
    reach =
    Math.max(reach, AutoMovieGeometryMath.hypot(p[0], p[1], p[2]));
  const rounding: number = 8 * Number.EPSILON * reach;
  const order: number[] = heights
    .map((_: number, i: number): number => i)
    .sort((a: number, b: number): number => heights[a]! - heights[b]!);
  const settled: number[] = [...heights];
  let last: number = -Infinity,
    level: number = 0;
  for (const i of order) {
    if (heights[i]! - last > rounding) level = heights[i]!;
    last = heights[i]!;
    settled[i] = level;
  }
  return settled;
}
