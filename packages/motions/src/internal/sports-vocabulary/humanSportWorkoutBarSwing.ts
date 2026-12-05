import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A swing on a bar. Default 3 repetitions of 1.9 s after a 1 s entry;
 * provisional (WorkoutHanging.KINDS).
 */
export const humanSportWorkoutBarSwing: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["barSwing"]
> = AutoMovieMotionHumanActionRow.of("barSwing", WORKOUT_LAW, {
  kind: "barSwing",
});
