import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * A ballroom closed hold.
 */
export const humanSportWorkoutClosedHold: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["closedHold"]
> = AutoMovieMotionHumanActionRow.of("closedHold", workout, {
  kind: "closedHold",
});
