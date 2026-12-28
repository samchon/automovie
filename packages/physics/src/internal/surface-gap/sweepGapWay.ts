import type { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";

import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import { poseCrossingPart } from "../surface-crossing/poseCrossingPart";
import type { IGapSweep } from "./IGapSweep";

/** Hold each triangle of a surface, and each box of its tree, at both ends of its way. */
export function sweepGapWay([start, end]: readonly [ICrossingSlot, ICrossingSlot]): IGapSweep {
  const from: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy =
    poseCrossingPart(start).tree;
  const to: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy = poseCrossingPart(end).tree;
  const corner: Float64Array = new Float64Array(from.corner.length);
  for (let at: number = 0; at < corner.length; at += 9)
    for (let axis: number = at; axis < at + 3; ++axis) {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let i: number = axis; i < at + 9; i += 3) {
        low = Math.min(low, from.corner[i]!, to.corner[i]!);
        high = Math.max(high, from.corner[i]!, to.corner[i]!);
      }
      corner[axis] = low;
      corner[axis + 3] = high;
      corner[axis + 6] = low;
    }
  return {
    from,
    to,
    boxes: {
      ...from,
      corner,
      box: from.box.map((value: number, i: number): number =>
        i % 6 < 3 ? Math.min(value, to.box[i]!) : Math.max(value, to.box[i]!),
      ),
    },
  };
}
