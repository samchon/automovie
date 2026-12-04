import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * A thigh trap, the ball not moved.
 */
export const humanSportWorkoutThighTrap: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["thighTrap"]
> = AutoMovieMotionHumanActionRow.of("thighTrap", workout, {
  kind: "thighTrap",
});
