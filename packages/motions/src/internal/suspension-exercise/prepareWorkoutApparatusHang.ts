import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import type { AutoMovieMotionHumanWorkout } from "../../templates/activity/exercise/AutoMovieMotionHumanWorkout";

/** Bind the fixed apparatus while preserving the two authored grip sites. */
export function prepareWorkoutApparatusHang(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IHang>,
  apparatus: "bar" | "rings",
): ReturnType<typeof AutoMovieMotionHumanApparatus.hold> {
  return AutoMovieMotionHumanApparatus.hold({
    ...context,
    params: { ...context.params, apparatus },
  });
}
