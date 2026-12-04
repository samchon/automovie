import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Deadlifts, without the bar. Default 5 repetitions of 2.7 s after a 0 s
 * entry; provisional (WorkoutStanding.KINDS).
 */
export const humanSportWorkoutDeadlift: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["deadlift"]
> = AutoMovieMotionHumanActionRow.of("deadlift", workout, {
  kind: "deadlift",
});
