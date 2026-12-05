import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Deadlifts, without the bar. Default 5 repetitions of 2.7 s after a 0 s
 * entry; provisional (WorkoutStanding.KINDS).
 */
export const humanSportWorkoutDeadlift: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["deadlift"]
> = AutoMovieMotionHumanActionRow.of("deadlift", WORKOUT_LAW, {
  kind: "deadlift",
});
