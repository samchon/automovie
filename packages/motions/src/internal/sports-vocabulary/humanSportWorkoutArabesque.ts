import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A ballet arabesque on the left foot.
 */
export const humanSportWorkoutArabesque: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["arabesque"]
> = AutoMovieMotionHumanActionRow.of("arabesque", WORKOUT_LAW, {
  kind: "arabesque",
});
