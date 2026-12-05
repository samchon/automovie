import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Glute bridges. Default 5 repetitions of 3 s after a 2.4 s entry;
 * provisional (WorkoutLying.KINDS).
 */
export const humanSportWorkoutGluteBridge: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["gluteBridge"]
> = AutoMovieMotionHumanActionRow.of("gluteBridge", WORKOUT_LAW, {
  kind: "gluteBridge",
});
