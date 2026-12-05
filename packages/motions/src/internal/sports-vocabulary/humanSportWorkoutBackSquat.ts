import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Back squats, without the bar. Default 5 repetitions of 3 s after a 0.8 s
 * entry; provisional (WorkoutStanding.KINDS).
 */
export const humanSportWorkoutBackSquat: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["backSquat"]
> = AutoMovieMotionHumanActionRow.of("backSquat", WORKOUT_LAW, {
  kind: "backSquat",
});
