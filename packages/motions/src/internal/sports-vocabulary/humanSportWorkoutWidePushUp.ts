import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Wide push-ups. Default 5 repetitions of 2 s after a 1.5 s entry;
 * provisional (WorkoutFloor.KINDS).
 */
export const humanSportWorkoutWidePushUp: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["widePushUp"]
> = AutoMovieMotionHumanActionRow.of("widePushUp", WORKOUT_LAW, {
  kind: "widePushUp",
});
