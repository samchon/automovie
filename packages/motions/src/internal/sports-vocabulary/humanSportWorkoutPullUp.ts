import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Pull-ups. Default 3 repetitions of 2.5 s after a 1 s entry; provisional
 * (WorkoutHanging.KINDS).
 */
export const humanSportWorkoutPullUp: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["pullUp"]
> = AutoMovieMotionHumanActionRow.of("pullUp", workout, {
  kind: "pullUp",
});
