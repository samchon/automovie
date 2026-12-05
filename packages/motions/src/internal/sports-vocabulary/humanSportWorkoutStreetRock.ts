import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A street rock with chest and head isolations.
 */
export const humanSportWorkoutStreetRock: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["streetRock"]
> = AutoMovieMotionHumanActionRow.of("streetRock", WORKOUT_LAW, {
  kind: "streetRock",
});
