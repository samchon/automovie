import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareHumanDriveCurve } from "./prepareHumanDriveCurve";

/** Keep an admitted two-key scalar's exact stops for bounded playback. */
export function prepareHumanStopScalarCurve(
  from: AutoMovieCoreMotionKeyCurve.IStopKey,
  to: AutoMovieCoreMotionKeyCurve.IStopKey,
): IAutoMovieMotionHumanPreparedCurve {
  return prepareHumanDriveCurve([from, to]);
}
