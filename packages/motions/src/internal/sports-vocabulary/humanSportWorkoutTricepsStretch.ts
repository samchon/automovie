import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * A triceps stretch.
 */
export const humanSportWorkoutTricepsStretch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["tricepsStretch"]
> = AutoMovieMotionHumanActionRow.of("tricepsStretch", workout, {
  kind: "tricepsStretch",
});
