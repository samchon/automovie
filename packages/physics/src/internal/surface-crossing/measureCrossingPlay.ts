import { AutoMovieGeometryMath } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { lowerGapNorm } from "../surface-gap/lowerGapNorm";
import { upperFrameProduct } from "../surface-gap/upperFrameProduct";

/** Upper change of each barycentric weight, even on a nearly flat face. */
export function measureCrossingPlay(corner: Float64Array, at: number, way: number): readonly number[] {
  // A weight's gradient has length opposite edge / twice area. Bound each
  // normal component before taking a norm, without squaring large values.
  function product(i: number, j: number, sign: number): number {
    const u = sign * corner[at + 3 + i]!, a = sign * corner[at + i]!;
    const v = corner[at + 6 + j]!, b = corner[at + j]!;
    const lo = lowerSum(u, -a), hi = upperSum(u, -a);
    const low = lowerSum(v, -b), high = upperSum(v, -b);
    return Math.max(
      upperFrameProduct(lo, low), upperFrameProduct(lo, high),
      upperFrameProduct(hi, low), upperFrameProduct(hi, high),
    );
  }
  function magnitude(i: number, j: number): number {
    return Math.max(
      0,
      -upperSum(product(i, j, 1), product(j, i, -1)),
      -upperSum(product(i, j, -1), product(j, i, 1)),
    );
  }
  const area = lowerGapNorm(magnitude(1, 2), magnitude(2, 0), magnitude(0, 1));
  if (area === 0) return [Infinity, Infinity, Infinity];
  function edge(from: number, to: number): number {
    const a = corner[at + from]!, b = corner[at + to]!;
    return upperSum(Math.max(a, b), -Math.min(a, b));
  }
  function play(from: number, to: number): number {
    if (way === 0) return 0;
    const length = upperHypot3(edge(from, to), edge(from + 1, to + 1), edge(from + 2, to + 2));
    const share = upperProduct(way, length) / area;
    return share < Number.MAX_VALUE ? AutoMovieGeometryMath.adjacentFloat64(share, true) : Infinity;
  }
  return [play(3, 6), play(6, 0), play(0, 3)];
}
