import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Pedalling a stationary bicycle. Default 8 repetitions of 0.8 s after a 2 s
 * entry; provisional (WorkoutLying.KINDS).
 */
export const humanSportWorkoutCycling: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["cycling"]
> = AutoMovieMotionHumanActionRow.of("cycling", workout, {
  kind: "cycling",
});
