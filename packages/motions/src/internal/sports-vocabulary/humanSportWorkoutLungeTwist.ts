import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * A lunge with a twist, in place.
 */
export const humanSportWorkoutLungeTwist: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["lungeTwist"]
> = AutoMovieMotionHumanActionRow.of("lungeTwist", workout, {
  kind: "lungeTwist",
});
