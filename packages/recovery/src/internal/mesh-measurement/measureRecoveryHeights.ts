import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * The coordinate of every point along one direction, in the unit of the
 * points for a unit direction.
 */
export function measureRecoveryHeights(
  points: readonly Readonly<AutoMovieVector3Tuple>[],
  direction: Readonly<AutoMovieVector3Tuple>,
): number[] {
  const [x, y, z]: Readonly<AutoMovieVector3Tuple> = direction;
  const heights: number[] = new Array<number>(points.length);
  for (let i: number = 0; i < points.length; i++) {
    const p: Readonly<AutoMovieVector3Tuple> = points[i]!;
    heights[i] = p[0] * x + p[1] * y + p[2] * z;
  }
  return heights;
}
