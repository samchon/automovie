import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanReachMeasuring as IMeasuring } from "./IHumanReachMeasuring";
import {
  prepareHumanReachMeasuredPoint as prepareMeasuredPoint,
} from "./prepareHumanReachMeasuredPoint";

/**
 * Prepare the reach measurement of a world-space point, which has no frame for
 * a goal to align on.
 */
export function prepareHumanReachPointMeasurement(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IMeasuring, "align">,
): (point: IAutoMovieVector3) => IAutoMovieMotionHumanReach.IMeasured {
  const measure = prepareMeasuredPoint(context, props);
  return (point) => measure(point).measured;
}
