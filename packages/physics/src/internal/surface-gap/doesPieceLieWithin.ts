import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometrySurfaceTreeOperations,
} from "@automovie/geometry";

import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { IGapSide } from "./IGapSide";
import { invertGapFrame } from "./invertGapFrame";
import { isUnbent } from "./isUnbent";
import { joinGapFrames } from "./joinGapFrames";
import { readGapInverse } from "./readGapInverse";
import { upperFrameProduct } from "./upperFrameProduct";

/** One representative suffices per connected piece if mapping it cannot cross the gap. */
export function doesPieceLieWithin(
  mover: ICrossingSlot,
  side: IGapSide,
  holder: ICrossingSlot,
  around: IGapSide,
  gap: number,
): boolean | null {
  if (!holder.shape.stated.closed) return false;
  const f = around.frame;
  const inverse = isUnbent(holder) ? readGapInverse(holder) : invertGapFrame(f);
  if (inverse === null) {
    // An exactly flat frame holds nothing. A failed numerical inversion
    // on an invertible holder says nothing about containment.
    const sign = AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
      [f[0]!, f[4]!, f[8]!], [f[3]!, f[7]!, f[2]!], [f[6]!, f[1]!, f[5]!],
      [-f[6]!, f[4]!, f[2]!], [-f[3]!, f[1]!, f[8]!], [-f[0]!, f[7]!, f[5]!],
    ]);
    return sign === 0 ? false : null;
  }
  const between = joinGapFrames(inverse, side.frame);
  if (between === null) return null;
  const { box } = around.tree;
  const point = new Float64Array(3);
  const place: [number, number, number] = [0, 0, 0];
  function residual(axis: number): number {
    let high = upperSum(side.frame[9 + axis]!, -f[9 + axis]!);
    let low = upperSum(f[9 + axis]!, -side.frame[9 + axis]!);
    for (let i = 0; i < 3; ++i) {
      const a = side.frame[3 * i + axis]!, b = f[3 * i + axis]!;
      high = upperSum(high, upperSum(upperFrameProduct(a, point[i]!), upperFrameProduct(-b, place[i]!)));
      low = upperSum(low, upperSum(upperFrameProduct(-a, point[i]!), upperFrameProduct(b, place[i]!)));
    }
    return Math.max(high, low);
  }
  for (const piece of mover.shape.form().pieces) {
    const at = 3 * piece[0]!;
    for (let i = 0; i < 3; ++i) point[i] = side.points[at + i]!;
    let near = true;
    for (let axis = 0; axis < 3; ++axis) {
      const x = between[axis]! * point[0]!, y = between[3 + axis]! * point[1]!;
      const z = between[6 + axis]! * point[2]!, origin = between[9 + axis]!;
      // Reject overflowing products before combining opposite infinities.
      if (Math.abs(x) + Math.abs(y) + Math.abs(z) + Math.abs(origin) === Infinity) return null;
      const along = x + y + z + origin;
      place[axis] = along;
      near &&= along >= box[axis]! && along <= box[axis + 3]!;
    }
    // The bounds of each sum round upwards, so an overflow ends at infinity and is refused.
    if (upperHypot3(residual(0), residual(1), residual(2)) >= gap) return null;
    if (near && AutoMovieGeometrySurfaceTreeOperations.countSurfaceTurns(around.tree, ...place) !== 0)
      return true;
  }
  return false;
}
