import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Rowing on a machine. Default 5 repetitions of 2.2 s after a 2 s entry;
 * provisional (WorkoutLying.KINDS).
 */
export const humanSportWorkoutRowing: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["rowing"]
> = AutoMovieMotionHumanActionRow.of("rowing", WORKOUT_LAW, {
  kind: "rowing",
});
