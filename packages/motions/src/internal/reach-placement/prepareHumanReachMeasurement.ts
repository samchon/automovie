import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { prepareHumanReachMeasurementFrame } from "./prepareHumanReachMeasurementFrame";

/** Prepare the reach measurement at a supplied frame target. */
export function prepareHumanReachMeasurement(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IAutoMovieMotionHumanReach.IMeasure, "time">,
): (t: number) => IAutoMovieMotionHumanReach.IMeasured {
  const read: (t: number) => IAutoMovieMotionHumanReach.IMeasuredFrame =
    prepareHumanReachMeasurementFrame(context, props);
  return (t: number): IAutoMovieMotionHumanReach.IMeasured =>
    read(t).measured;
}
