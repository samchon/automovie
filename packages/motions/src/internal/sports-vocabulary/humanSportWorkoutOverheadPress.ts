import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Overhead presses, without the bar. Default 5 repetitions of 2 s after a 0.8
 * s entry; provisional (WorkoutStanding.KINDS).
 */
export const humanSportWorkoutOverheadPress: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["overheadPress"]
> = AutoMovieMotionHumanActionRow.of("overheadPress", WORKOUT_LAW, {
  kind: "overheadPress",
});
