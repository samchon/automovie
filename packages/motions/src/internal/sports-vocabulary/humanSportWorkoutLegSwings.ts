import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Leg swings. Default 6 repetitions of 1.3 s after a 0 s entry; provisional
 * (WorkoutStanding.KINDS).
 */
export const humanSportWorkoutLegSwings: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["legSwings"]
> = AutoMovieMotionHumanActionRow.of("legSwings", WORKOUT_LAW, {
  kind: "legSwings",
});
