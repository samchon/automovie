import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Karate's low block.
 */
export const humanSportWorkoutLowBlock: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["lowBlock"]
> = AutoMovieMotionHumanActionRow.of("lowBlock", workout, {
  kind: "lowBlock",
});
