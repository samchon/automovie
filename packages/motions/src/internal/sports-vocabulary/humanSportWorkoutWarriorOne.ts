import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Warrior I of yoga.
 */
export const humanSportWorkoutWarriorOne: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["warriorOne"]
> = AutoMovieMotionHumanActionRow.of("warriorOne", workout, {
  kind: "warriorOne",
});
