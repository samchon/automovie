import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A dead hang from a bar. Held 10 s after a 1 s entry; provisional
 * (WorkoutHanging.KINDS).
 */
export const humanSportWorkoutDeadHang: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["deadHang"]
> = AutoMovieMotionHumanActionRow.of("deadHang", WORKOUT_LAW, {
  kind: "deadHang",
});
