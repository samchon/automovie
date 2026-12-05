import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Karate's front stance.
 */
export const humanSportWorkoutFrontStance: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["frontStance"]
> = AutoMovieMotionHumanActionRow.of("frontStance", WORKOUT_LAW, {
  kind: "frontStance",
});
