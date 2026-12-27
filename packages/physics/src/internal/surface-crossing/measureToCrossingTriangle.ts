import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";

import type { ICrossingPart } from "./ICrossingPart";

/** Metres from a point to one triangle of a surface at its present place. */
export function measureToCrossingTriangle(
  { positions, indices }: ICrossingPart,
  triangle: number,
  [x, y, z]: readonly [number, number, number],
  weights: Float64Array,
): number {
  const a: number = 3 * indices[3 * triangle]!;
  const b: number = 3 * indices[3 * triangle + 1]!;
  const c: number = 3 * indices[3 * triangle + 2]!;
  return Math.sqrt(
    AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
      x,
      y,
      z,
      positions[a]!,
      positions[a + 1]!,
      positions[a + 2]!,
      positions[b]!,
      positions[b + 1]!,
      positions[b + 2]!,
      positions[c]!,
      positions[c + 1]!,
      positions[c + 2]!,
      weights,
    ),
  );
}
