import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Hanging knee raises. Default 5 repetitions of 2 s after a 1 s entry;
 * provisional (WorkoutHanging.KINDS).
 */
export const humanSportWorkoutKneeRaise: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["kneeRaise"]
> = AutoMovieMotionHumanActionRow.of("kneeRaise", WORKOUT_LAW, {
  kind: "kneeRaise",
});
