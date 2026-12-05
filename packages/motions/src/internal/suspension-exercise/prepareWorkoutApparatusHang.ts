import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanApparatus } from "../../exercise/AutoMovieMotionHumanApparatus";
import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";

/** Bind the fixed apparatus while preserving the two authored grip sites. */
export function prepareWorkoutApparatusHang(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IHang>,
  apparatus: "bar" | "rings",
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanApparatus.hold({
    ...context,
    params: { ...context.params, apparatus },
  });
}
