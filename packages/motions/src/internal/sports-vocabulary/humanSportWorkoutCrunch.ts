import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Crunches. Default 8 repetitions of 1.6 s after a 2.4 s entry; provisional
 * (WorkoutLying.KINDS).
 */
export const humanSportWorkoutCrunch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["crunch"]
> = AutoMovieMotionHumanActionRow.of("crunch", WORKOUT_LAW, {
  kind: "crunch",
});
