import {
  AutoMovieEnginePhysicalRotationVector,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { findPreparedSegment } from "./findPreparedSegment";
import { readPreparedComponent } from "./readPreparedComponent";

/*
 * A width-4 curve's rotation at a second: the segment's origin turned by the
 * exponential of its rotation vector in the origin's own frame,
 * `origin * exp(v)`.
 */
export function readPreparedRotation(
  curve: IAutoMovieMotionHumanPreparedCurve,
  seconds: number,
): IAutoMovieQuaternion {
  const segment: number = findPreparedSegment(curve, seconds);
  return AutoMovieEngineQuaternion.multiply(
    {
      x: curve.origins![4 * segment]!,
      y: curve.origins![4 * segment + 1]!,
      z: curve.origins![4 * segment + 2]!,
      w: curve.origins![4 * segment + 3]!,
    },
    AutoMovieEnginePhysicalRotationVector.exp({
      x: readPreparedComponent(curve, segment, 0, seconds),
      y: readPreparedComponent(curve, segment, 1, seconds),
      z: readPreparedComponent(curve, segment, 2, seconds),
    }),
  );
}
