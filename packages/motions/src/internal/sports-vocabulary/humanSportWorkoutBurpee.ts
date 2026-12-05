import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Burpees, without the jump. Default 3 repetitions of 1.1 s after a 0.8 s
 * entry; provisional (WorkoutFloor.KINDS).
 */
export const humanSportWorkoutBurpee: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["burpee"]
> = AutoMovieMotionHumanActionRow.of("burpee", WORKOUT_LAW, {
  kind: "burpee",
});
