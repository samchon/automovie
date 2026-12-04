import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Hanging knee raises. Default 5 repetitions of 2 s after a 1 s entry;
 * provisional (WorkoutHanging.KINDS).
 */
export const humanSportWorkoutKneeRaise: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["kneeRaise"]
> = AutoMovieMotionHumanActionRow.of("kneeRaise", workout, {
  kind: "kneeRaise",
});
