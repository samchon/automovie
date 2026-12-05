import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Arm circles. Default 5 repetitions of 1.4 s after a 0.3 s entry;
 * provisional (WorkoutStanding.KINDS).
 */
export const humanSportWorkoutArmCircles: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["armCircles"]
> = AutoMovieMotionHumanActionRow.of("armCircles", WORKOUT_LAW, {
  kind: "armCircles",
});
