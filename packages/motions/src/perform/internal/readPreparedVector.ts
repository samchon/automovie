import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { findPreparedSegment } from "./findPreparedSegment";
import { readPreparedComponent } from "./readPreparedComponent";

/*
 * A width-3 curve's value at a second, its end values held outside its keys.
 */
export function readPreparedVector(
  curve: IAutoMovieMotionHumanPreparedCurve,
  seconds: number,
): IAutoMovieVector3 {
  const segment: number = findPreparedSegment(curve, seconds);
  return {
    x: readPreparedComponent(curve, segment, 0, seconds),
    y: readPreparedComponent(curve, segment, 1, seconds),
    z: readPreparedComponent(curve, segment, 2, seconds),
  };
}
