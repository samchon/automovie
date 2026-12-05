import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Kettlebell swings, without the bell. Default 8 repetitions of 0.9 s after a
 * 0.8 s entry; provisional (WorkoutStanding.KINDS).
 */
export const humanSportWorkoutKettlebellSwing: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["kettlebellSwing"]
> = AutoMovieMotionHumanActionRow.of("kettlebellSwing", WORKOUT_LAW, {
  kind: "kettlebellSwing",
});
