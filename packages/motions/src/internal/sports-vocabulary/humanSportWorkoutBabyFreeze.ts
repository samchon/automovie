import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A breaking baby freeze on both hands. Held 2 s after a 1.5 s entry;
 * provisional (WorkoutDance.KINDS).
 */
export const humanSportWorkoutBabyFreeze: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["babyFreeze"]
> = AutoMovieMotionHumanActionRow.of("babyFreeze", WORKOUT_LAW, {
  kind: "babyFreeze",
});
