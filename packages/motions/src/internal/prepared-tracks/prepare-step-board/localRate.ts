import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pointRate } from "./pointRate";

/** Subtract material motion before expressing a point rate in the carrier. */
export function localRate(
  frame: IAutoMovieMotionFrameSample,
  point: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(frame.transform.rotation),
    AutoMovieCoreVector3.subtract(velocity, pointRate(frame, point)),
  );
}
