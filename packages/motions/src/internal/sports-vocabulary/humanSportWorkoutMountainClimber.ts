import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Mountain climbers. Default 8 repetitions of 0.6 s after a 1.5 s entry;
 * provisional (WorkoutFloor.KINDS).
 */
export const humanSportWorkoutMountainClimber: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["mountainClimber"]
> = AutoMovieMotionHumanActionRow.of("mountainClimber", workout, {
  kind: "mountainClimber",
});
