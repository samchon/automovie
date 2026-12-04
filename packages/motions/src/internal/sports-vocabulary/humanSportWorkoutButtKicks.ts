import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Butt kicks in place. Default 8 repetitions of 0.4 s after a 0 s entry;
 * provisional (WorkoutStanding.KINDS).
 */
export const humanSportWorkoutButtKicks: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["buttKicks"]
> = AutoMovieMotionHumanActionRow.of("buttKicks", workout, {
  kind: "buttKicks",
});
