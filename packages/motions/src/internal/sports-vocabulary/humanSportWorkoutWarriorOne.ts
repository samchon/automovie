import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Warrior I of yoga.
 */
export const humanSportWorkoutWarriorOne: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["warriorOne"]
> = AutoMovieMotionHumanActionRow.of("warriorOne", WORKOUT_LAW, {
  kind: "warriorOne",
});
