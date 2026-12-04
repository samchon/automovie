import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * A chest trap, the ball not moved.
 */
export const humanSportWorkoutChestTrap: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["chestTrap"]
> = AutoMovieMotionHumanActionRow.of("chestTrap", workout, {
  kind: "chestTrap",
});
