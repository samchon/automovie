import { AutoMovieGeometrySurfaceTreeOperations } from "@automovie/geometry";

import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { IGapSide } from "./IGapSide";
import { invertGapFrame } from "./invertGapFrame";
import { joinGapFrames } from "./joinGapFrames";

/**
 * Whether a piece of one surface lies within another one that it does not touch.
 *
 * A piece hangs together, so one of its vertices tells for all. A surface that is not closed and
 * one that is flat hold nothing.
 *
 * @param mover The surface whose pieces are asked, read as `side`.
 * @param holder The other one, read as `around`.
 */
export function doesPieceLieWithin(
  mover: ICrossingSlot,
  side: IGapSide,
  holder: ICrossingSlot,
  around: IGapSide,
  precomputedBetween?: Float64Array | null,
): boolean {
  if (!holder.shape.stated.closed) return false;
  let between: Float64Array;
  if (precomputedBetween !== undefined) {
    if (precomputedBetween === null) return false;
    between = precomputedBetween;
  } else {
    const inverse: Float64Array | null = invertGapFrame(around.frame);
    if (inverse === null) return false;
    between = joinGapFrames(inverse, side.frame);
  }
  const { box }: IGapSide["tree"] = around.tree;
  const { points }: IGapSide = side;
  const place: [number, number, number] = [0, 0, 0];
  for (const piece of mover.shape.form().pieces) {
    const at: number = 3 * piece[0]!;
    let near: boolean = true;
    for (let axis: number = 0; near && axis < 3; ++axis) {
      const along: number =
        between[axis]! * points[at]! +
        between[3 + axis]! * points[at + 1]! +
        between[6 + axis]! * points[at + 2]! +
        between[9 + axis]!;
      place[axis] = along;
      near = along >= box[axis]! && along <= box[axis + 3]!;
    }
    if (
      near &&
      AutoMovieGeometrySurfaceTreeOperations.countSurfaceTurns(around.tree, ...place) !== 0
    )
      return true;
  }
  return false;
}
