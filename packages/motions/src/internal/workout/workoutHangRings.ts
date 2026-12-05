import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { prepareWorkoutApparatusHang } from "../suspension-exercise/prepareWorkoutApparatusHang";

import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";

/**
 * Settle into a hang from two still rings and retain both grips.
 */
export function workoutHangRings(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IHang>,
): IAutoMovieMotionHumanPrepared {
  return prepareWorkoutApparatusHang(context, "rings");
}
