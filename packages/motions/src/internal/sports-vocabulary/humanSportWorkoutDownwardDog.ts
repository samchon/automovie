import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * The downward dog of yoga. Held 15 s after a 2 s entry; provisional
 * (WorkoutFloor.KINDS).
 */
export const humanSportWorkoutDownwardDog: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["downwardDog"]
> = AutoMovieMotionHumanActionRow.of("downwardDog", WORKOUT_LAW, {
  kind: "downwardDog",
});
