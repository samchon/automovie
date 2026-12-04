import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * A breaking baby freeze on both hands. Held 2 s after a 1.5 s entry;
 * provisional (WorkoutDance.KINDS).
 */
export const humanSportWorkoutBabyFreeze: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["babyFreeze"]
> = AutoMovieMotionHumanActionRow.of("babyFreeze", workout, {
  kind: "babyFreeze",
});
