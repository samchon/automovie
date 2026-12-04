import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Warrior II of yoga.
 */
export const humanSportWorkoutWarriorTwo: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["warriorTwo"]
> = AutoMovieMotionHumanActionRow.of("warriorTwo", workout, {
  kind: "warriorTwo",
});
