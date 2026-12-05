import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A triceps stretch.
 */
export const humanSportWorkoutTricepsStretch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["tricepsStretch"]
> = AutoMovieMotionHumanActionRow.of("tricepsStretch", WORKOUT_LAW, {
  kind: "tricepsStretch",
});
