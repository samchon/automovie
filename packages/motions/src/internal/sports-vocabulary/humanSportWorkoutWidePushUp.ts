import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Wide push-ups. Default 5 repetitions of 2 s after a 1.5 s entry;
 * provisional (WorkoutFloor.KINDS).
 */
export const humanSportWorkoutWidePushUp: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["widePushUp"]
> = AutoMovieMotionHumanActionRow.of("widePushUp", workout, {
  kind: "widePushUp",
});
