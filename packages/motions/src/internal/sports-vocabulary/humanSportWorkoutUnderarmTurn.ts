import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * The follower's underarm turn.
 */
export const humanSportWorkoutUnderarmTurn: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["underarmTurn"]
> = AutoMovieMotionHumanActionRow.of("underarmTurn", WORKOUT_LAW, {
  kind: "underarmTurn",
});
