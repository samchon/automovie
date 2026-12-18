import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesTravel,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanReachMeasuredTarget } from "../reach-placement/prepareHumanReachMeasuredTarget";
import { prepareHumanReferenceDistance } from "../motion-compiler/frame/prepareHumanReferenceDistance";

/** A timed movement's distance, measured at the action's start when declared by reference. */
export function measurePhaseTravel(
  context: IAutoMovieMotionHumanActionContext,
  travel: number | IAutoMovieMotionHumanPhasesTravel,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  if (typeof travel === "number") return { success: true, value: travel };
  if (travel.type === "frames")
    return prepareHumanReferenceDistance(context, travel)(0);
  // Only the travel is read, so the trunk's lean toward a far target is not searched.
  const reading: ReturnType<ReturnType<ReturnType<typeof prepareHumanReachMeasuredTarget>>> =
    prepareHumanReachMeasuredTarget(context, travel, false)(travel.target)(0);
  return reading.success
    ? { ...reading, value: reading.value.measured.travel }
    : reading;
}
