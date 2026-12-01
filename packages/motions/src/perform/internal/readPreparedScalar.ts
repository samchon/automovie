import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { findPreparedSegment } from "./findPreparedSegment";
import { readPreparedComponent } from "./readPreparedComponent";

/*
 * A width-1 curve's value at a second, its end values held outside its keys.
 */
export function readPreparedScalar(
  curve: IAutoMovieMotionHumanPreparedCurve,
  seconds: number,
): number {
  return readPreparedComponent(
    curve,
    findPreparedSegment(curve, seconds),
    0,
    seconds,
  );
}
