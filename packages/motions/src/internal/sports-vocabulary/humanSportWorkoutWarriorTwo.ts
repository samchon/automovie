import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Warrior II of yoga.
 */
export const humanSportWorkoutWarriorTwo: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["warriorTwo"]
> = AutoMovieMotionHumanActionRow.of("warriorTwo", WORKOUT_LAW, {
  kind: "warriorTwo",
});
