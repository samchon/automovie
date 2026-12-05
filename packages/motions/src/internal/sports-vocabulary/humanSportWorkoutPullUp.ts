import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Pull-ups. Default 3 repetitions of 2.5 s after a 1 s entry; provisional
 * (WorkoutHanging.KINDS).
 */
export const humanSportWorkoutPullUp: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["pullUp"]
> = AutoMovieMotionHumanActionRow.of("pullUp", WORKOUT_LAW, {
  kind: "pullUp",
});
