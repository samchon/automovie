import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Chin-ups. Default 3 repetitions of 2.5 s after a 1 s entry; provisional
 * (WorkoutHanging.KINDS).
 */
export const humanSportWorkoutChinUp: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["chinUp"]
> = AutoMovieMotionHumanActionRow.of("chinUp", workout, {
  kind: "chinUp",
});
