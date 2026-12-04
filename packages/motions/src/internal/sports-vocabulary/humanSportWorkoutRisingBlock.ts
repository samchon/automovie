import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Karate's rising block.
 */
export const humanSportWorkoutRisingBlock: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["risingBlock"]
> = AutoMovieMotionHumanActionRow.of("risingBlock", workout, {
  kind: "risingBlock",
});
