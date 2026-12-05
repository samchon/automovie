import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Karate's low block.
 */
export const humanSportWorkoutLowBlock: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["lowBlock"]
> = AutoMovieMotionHumanActionRow.of("lowBlock", WORKOUT_LAW, {
  kind: "lowBlock",
});
