import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { upperFrameProduct } from "../surface-gap/upperFrameProduct";

/**
 * A nearest-feature estimate alone cannot exclude a pair. Use its direction
 * to bound every corner difference against the reach of the two surfaces.
 * A point faces a triangle, or the first two vertices face the last two.
 */
export function meshFeaturesApart(
  places: Float64Array,
  a: number,
  b: number,
  c: number,
  d: number,
  corner: boolean,
  weights: ArrayLike<number>,
  reach: number,
): boolean {
  function offset(axis: number): number {
    const p = places[3 * a + axis]!, q = places[3 * b + axis]!;
    const r = places[3 * c + axis]!, s = places[3 * d + axis]!;
    return corner
      ? p - q - weights[1]! * (r - q) - weights[2]! * (s - q)
      : p - r + weights[0]! * (q - p) - weights[1]! * (s - r);
  }
  const x = offset(0), y = offset(1), z = offset(2);
  const length = upperHypot3(x, y, z);
  // Without a length, or where it overflowed, no direction is known.
  const isDirected: boolean = length > 0 && length < Infinity;
  if (!isDirected) return false;
  const limit = upperProduct(length, reach);
  function beyond(i: number, j: number): boolean {
    const p = 3 * i, q = 3 * j;
    function lower(axis: number, n: number): number {
      const u = places[p + axis]!, v = places[q + axis]!;
      const difference = n < 0 ? upperSum(u, -v) : lowerSum(u, -v);
      return -upperFrameProduct(-n, difference);
    }
    return lowerSum(lowerSum(lower(0, x), lower(1, y)), lower(2, z)) > limit;
  }
  return corner
    ? beyond(a, b) && beyond(a, c) && beyond(a, d)
    : beyond(a, c) && beyond(a, d) && beyond(b, c) && beyond(b, d);
}
