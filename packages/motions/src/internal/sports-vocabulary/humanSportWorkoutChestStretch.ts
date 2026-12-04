import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * A chest stretch.
 */
export const humanSportWorkoutChestStretch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["chestStretch"]
> = AutoMovieMotionHumanActionRow.of("chestStretch", workout, {
  kind: "chestStretch",
});
