import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * A standing calf stretch.
 */
export const humanSportWorkoutCalfStretch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["calfStretch"]
> = AutoMovieMotionHumanActionRow.of("calfStretch", workout, {
  kind: "calfStretch",
});
