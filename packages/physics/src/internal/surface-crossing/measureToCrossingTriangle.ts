import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";
import { upperFrameProduct } from "../surface-gap/upperFrameProduct";
import type { ICrossingPart } from "./ICrossingPart";

/** Upper distance to a point of the triangle, for certifying an entire chord. */
export function measureToCrossingTriangle(
  { positions, indices }: ICrossingPart,
  triangle: number,
  [x, y, z]: readonly [number, number, number],
  weights: Float64Array,
): number {
  const a: number = 3 * indices[3 * triangle]!;
  const b: number = 3 * indices[3 * triangle + 1]!;
  const c: number = 3 * indices[3 * triangle + 2]!;
  AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
    x, y, z,
    positions[a]!, positions[a + 1]!, positions[a + 2]!,
    positions[b]!, positions[b + 1]!, positions[b + 2]!,
    positions[c]!, positions[c + 1]!, positions[c + 2]!,
    weights,
  );
  // The nearest feature only suggests weights. Keep the implied third
  // weight nonnegative even when the rounded shares sum to more than one.
  const u = Math.min(1, Math.max(0, weights[1]!));
  const v = Math.min(lowerSum(1, -u), Math.max(0, weights[2]!));
  if (!(u >= 0 && v >= 0)) return Infinity;
  function bound(axis: number, point: number): number {
    const base = positions[a + axis]!, end = positions[b + axis]!, tip = positions[c + axis]!;
    const high = upperSum(upperSum(base, -point), upperSum(
      upperFrameProduct(u, upperSum(end, -base)),
      upperFrameProduct(v, upperSum(tip, -base)),
    ));
    const negative = upperSum(upperSum(point, -base), upperSum(
      upperFrameProduct(u, upperSum(base, -end)),
      upperFrameProduct(v, upperSum(base, -tip)),
    ));
    return Math.max(high, negative);
  }
  const dx = bound(0, x), dy = bound(1, y), dz = bound(2, z);
  if (dx === 0 && dy === 0) return dz;
  if ((dx === 0 || dy === 0) && dz === 0) return Math.max(dx, dy);
  return upperHypot3(dx, dy, dz);
}
