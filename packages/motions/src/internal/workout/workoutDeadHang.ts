import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { prepareWorkoutApparatusHang } from "../suspension-exercise/prepareWorkoutApparatusHang";

import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";

/**
 * Hold the body at arm's length from a bar with two fixed grip sites.
 */
export function workoutDeadHang(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IHang>,
): IAutoMovieMotionHumanPrepared {
  return prepareWorkoutApparatusHang(context, "bar");
}
