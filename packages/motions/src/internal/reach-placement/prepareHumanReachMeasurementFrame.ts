import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  prepareHumanReachMeasuredTarget as prepareMeasured,
} from "./prepareHumanReachMeasuredTarget";

/** Prepare the target frame and reach measurement at the same second. */
export function prepareHumanReachMeasurementFrame(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IAutoMovieMotionHumanReach.IMeasure, "time">,
): (
  t: number,
) => IAutoMovieResult<IAutoMovieMotionHumanReach.IMeasuredFrame, IAutoMovieMotionError, null> {
  return prepareMeasured(context, props)(props.target);
}
