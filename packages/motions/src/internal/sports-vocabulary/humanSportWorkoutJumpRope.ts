import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Skipping rope, the rope not shown. Default 10 repetitions of 0.3 s after a
 * 0.3 s entry; provisional (WorkoutStanding.KINDS).
 */
export const humanSportWorkoutJumpRope: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["jumpRope"]
> = AutoMovieMotionHumanActionRow.of("jumpRope", workout, {
  kind: "jumpRope",
});
