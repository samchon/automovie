import { AutoMovieGeometrySegmentGeometryOperations } from "@automovie/geometry";

import type { ICrossingPart } from "./ICrossingPart";

/**
 * Measure how far a place lies from the rims of a surface.
 *
 * @returns Metres and by how much rounding may misstate them. A surface without a rim is
 *   infinitely far.
 */
export function measureRimDistance(
  { rims, edges, positions }: Pick<ICrossingPart, "rims" | "edges" | "positions">,
  point: readonly [number, number, number],
): { readonly distance: number; readonly error: number } {
  if (rims.length === 0) return { distance: Infinity, error: 0 };
  const place: Float64Array = Float64Array.from(point);
  const shares: Float64Array = new Float64Array(2);
  let squared: number = Infinity;
  let size: number = Math.max(Math.abs(point[0]), Math.abs(point[1]), Math.abs(point[2]));
  for (const rim of rims) {
    const from: number = 3 * edges[2 * rim]!;
    const to: number = 3 * edges[2 * rim + 1]!;
    squared = Math.min(
      squared,
      AutoMovieGeometrySegmentGeometryOperations.closestPackedSegments(
        place, 0, 0, positions, from, to, shares,
      ),
    );
    for (let axis: number = 0; axis < 3; ++axis)
      size = Math.max(size, Math.abs(positions[from + axis]!), Math.abs(positions[to + axis]!));
  }
  return { distance: Math.sqrt(squared), error: ROUNDING * size };
}

/**
 * Each coordinate of the way between the two points costs a few operations on numbers up to
 * twice the greatest coordinate, and a rounded share moves the point by no more than that along
 * the rim. 128 units of rounding leave room for the three coordinates, the squares and the root.
 */
const ROUNDING: number = 128 * Number.EPSILON;
