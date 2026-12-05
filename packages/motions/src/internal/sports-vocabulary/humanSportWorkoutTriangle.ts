import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * The triangle of yoga.
 */
export const humanSportWorkoutTriangle: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["triangle"]
> = AutoMovieMotionHumanActionRow.of("triangle", WORKOUT_LAW, {
  kind: "triangle",
});
