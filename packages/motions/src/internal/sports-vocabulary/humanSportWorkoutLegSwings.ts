import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Leg swings. Default 6 repetitions of 1.3 s after a 0 s entry; provisional
 * (WorkoutStanding.KINDS).
 */
export const humanSportWorkoutLegSwings: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["legSwings"]
> = AutoMovieMotionHumanActionRow.of("legSwings", workout, {
  kind: "legSwings",
});
