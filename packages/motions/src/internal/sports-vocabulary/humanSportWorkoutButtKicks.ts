import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Butt kicks in place. Default 8 repetitions of 0.4 s after a 0 s entry;
 * provisional (WorkoutStanding.KINDS).
 */
export const humanSportWorkoutButtKicks: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["buttKicks"]
> = AutoMovieMotionHumanActionRow.of("buttKicks", WORKOUT_LAW, {
  kind: "buttKicks",
});
