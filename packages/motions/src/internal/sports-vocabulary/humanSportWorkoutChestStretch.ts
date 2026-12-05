import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A chest stretch.
 */
export const humanSportWorkoutChestStretch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["chestStretch"]
> = AutoMovieMotionHumanActionRow.of("chestStretch", WORKOUT_LAW, {
  kind: "chestStretch",
});
