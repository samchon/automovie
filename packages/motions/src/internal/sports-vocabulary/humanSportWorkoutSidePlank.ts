import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A side plank. Held 20 s after a 2.4 s entry; provisional
 * (WorkoutLying.KINDS).
 */
export const humanSportWorkoutSidePlank: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["sidePlank"]
> = AutoMovieMotionHumanActionRow.of("sidePlank", WORKOUT_LAW, {
  kind: "sidePlank",
});
