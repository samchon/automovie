import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A lunge with a twist, in place.
 */
export const humanSportWorkoutLungeTwist: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["lungeTwist"]
> = AutoMovieMotionHumanActionRow.of("lungeTwist", WORKOUT_LAW, {
  kind: "lungeTwist",
});
