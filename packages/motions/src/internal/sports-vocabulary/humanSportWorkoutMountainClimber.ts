import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Mountain climbers. Default 8 repetitions of 0.6 s after a 1.5 s entry;
 * provisional (WorkoutFloor.KINDS).
 */
export const humanSportWorkoutMountainClimber: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["mountainClimber"]
> = AutoMovieMotionHumanActionRow.of("mountainClimber", WORKOUT_LAW, {
  kind: "mountainClimber",
});
