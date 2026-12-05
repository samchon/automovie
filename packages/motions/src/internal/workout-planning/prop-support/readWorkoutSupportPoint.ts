import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanWorkoutSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readWorkoutPropSupport } from "./readWorkoutPropSupport";
import type { WorkoutSupportContext } from "./WorkoutSupportContext";

/**
 * Read the point where a prop bears the workout at entry.
 *
 * The point is in world metres and lies midway between two named affordances.
 * A missing affordance refuses the workout.
 */
export function readWorkoutSupportPoint(
  context: Pick<IAutoMovieMotionHumanActionContext, WorkoutSupportContext>,
  on: IAutoMovieMotionHumanWorkoutSupport.IAtOn,
): IAutoMovieVector3 {
  return readWorkoutPropSupport(context, on).point;
}
