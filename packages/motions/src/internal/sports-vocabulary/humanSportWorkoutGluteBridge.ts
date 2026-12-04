import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Glute bridges. Default 5 repetitions of 3 s after a 2.4 s entry;
 * provisional (WorkoutLying.KINDS).
 */
export const humanSportWorkoutGluteBridge: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["gluteBridge"]
> = AutoMovieMotionHumanActionRow.of("gluteBridge", workout, {
  kind: "gluteBridge",
});
