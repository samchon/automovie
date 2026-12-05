import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Karate's rising block.
 */
export const humanSportWorkoutRisingBlock: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["risingBlock"]
> = AutoMovieMotionHumanActionRow.of("risingBlock", WORKOUT_LAW, {
  kind: "risingBlock",
});
