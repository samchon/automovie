import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pointRate } from "./pointRate";

/** Subtract material motion before expressing a point rate in the carrier. */
export function localRate(frame: IAutoMovieMotionFrameSample, point: IAutoMovieVector3, velocity: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(frame.transform.rotation),
    AutoMovieEngineVector3.subtract(velocity, pointRate(frame, point)),
  );
}
