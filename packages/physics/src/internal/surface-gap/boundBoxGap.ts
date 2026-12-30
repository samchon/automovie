import { AutoMovieGeometryMath } from "@automovie/geometry";

import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import { readGapInverse } from "./readGapInverse";
import { upperFrameProduct } from "./upperFrameProduct";

/**
 * Lower bound on signed box separation along either frame's face directions.
 *
 * An inverse supplies candidate directions only. Project both original boxes
 * onto each rounded direction so even an ill-conditioned inverse cannot
 * increase a gap. A negative result bounds the thickness of the overlap.
 */
export function boundBoxGap(a: ICrossingSlot, b: ICrossingSlot): number {
  let best: number = -Infinity;
  function measure(inverse: Float64Array | null): void {
    if (inverse === null) return;
    for (let axis: number = 0; axis < 3; ++axis) {
      const u: number = inverse[axis]!;
      const v: number = inverse[axis + 3]!;
      const w: number = inverse[axis + 6]!;
      const scale: number = Math.max(Math.abs(u), Math.abs(v), Math.abs(w));
      // An overflowing inverse provides no direction.
      if (scale === 0 || scale === Infinity) continue;
      const x: number = u / scale, y: number = v / scale, z: number = w / scale;
      const gap: number = Math.max(
        -upperSum(support(a, x, y, z), support(b, -x, -y, -z)),
        -upperSum(support(a, -x, -y, -z), support(b, x, y, z)),
      );
      // At least one component has magnitude one. For negative gaps this
      // lower bound on the norm already gives a conservative quotient.
      if (gap <= best) continue;
      const distance: number = gap <= 0 || (x === 0 && y === 0) ||
        (y === 0 && z === 0) || (z === 0 && x === 0)
        ? gap
        : AutoMovieGeometryMath.adjacentFloat64(gap / upperHypot3(x, y, z), false);
      if (distance > best) best = distance;
    }
  }
  measure(readGapInverse(a));
  if (a !== b) measure(readGapInverse(b));
  return best;
}

/** Greatest projection of a point in the affine image of the local box. */
function support(
  { place, extent }: ICrossingSlot,
  x: number,
  y: number,
  z: number,
): number {
  function dot(at: number, sign: number): number {
    return upperSum(
      upperSum(upperFrameProduct(sign * x, place[at]!), upperFrameProduct(sign * y, place[at + 1]!)),
      upperFrameProduct(sign * z, place[at + 2]!),
    );
  }
  let high: number = dot(9, 1);
  for (let i: number = 0; i < 3; ++i) {
    const lo: number = extent[i]!, hi: number = extent[i + 3]!;
    const positive: number = hi > 0 ? dot(3 * i, 1) : 0;
    const negative: number = lo < 0 ? dot(3 * i, -1) : 0;
    high = upperSum(high, Math.max(
      upperFrameProduct(lo < 0 ? negative : positive, Math.abs(lo)),
      upperFrameProduct(hi < 0 ? negative : positive, Math.abs(hi)),
    ));
  }
  return high;
}
