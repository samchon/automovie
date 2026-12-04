import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * A ballet arabesque on the left foot.
 */
export const humanSportWorkoutArabesque: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["arabesque"]
> = AutoMovieMotionHumanActionRow.of("arabesque", workout, {
  kind: "arabesque",
});
