import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A thigh trap, the ball not moved.
 */
export const humanSportWorkoutThighTrap: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["thighTrap"]
> = AutoMovieMotionHumanActionRow.of("thighTrap", WORKOUT_LAW, {
  kind: "thighTrap",
});
