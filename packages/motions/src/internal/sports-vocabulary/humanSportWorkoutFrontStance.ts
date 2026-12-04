import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Karate's front stance.
 */
export const humanSportWorkoutFrontStance: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["frontStance"]
> = AutoMovieMotionHumanActionRow.of("frontStance", workout, {
  kind: "frontStance",
});
