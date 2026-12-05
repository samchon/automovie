import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A standing calf stretch.
 */
export const humanSportWorkoutCalfStretch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["calfStretch"]
> = AutoMovieMotionHumanActionRow.of("calfStretch", WORKOUT_LAW, {
  kind: "calfStretch",
});
