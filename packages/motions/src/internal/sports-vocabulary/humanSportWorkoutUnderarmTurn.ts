import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * The follower's underarm turn.
 */
export const humanSportWorkoutUnderarmTurn: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["underarmTurn"]
> = AutoMovieMotionHumanActionRow.of("underarmTurn", workout, {
  kind: "underarmTurn",
});
