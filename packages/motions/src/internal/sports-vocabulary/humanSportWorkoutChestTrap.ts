import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A chest trap, the ball not moved.
 */
export const humanSportWorkoutChestTrap: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["chestTrap"]
> = AutoMovieMotionHumanActionRow.of("chestTrap", WORKOUT_LAW, {
  kind: "chestTrap",
});
