import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareFindPreparedSegment } from "./findPreparedSegment";
import { prepareReadPreparedComponent } from "./readPreparedComponent";

/*
 * A width-1 curve's value at a second, its end values held outside its keys.
 */
export function prepareReadPreparedScalar(
  curve: IAutoMovieMotionHumanPreparedCurve,
): (t: number) => number {
  const segment: (t: number) => number = prepareFindPreparedSegment(curve);
  const value: (segment: number, t: number) => number =
    prepareReadPreparedComponent(curve, 0);
  return (t: number): number => value(segment(t), t);
}
