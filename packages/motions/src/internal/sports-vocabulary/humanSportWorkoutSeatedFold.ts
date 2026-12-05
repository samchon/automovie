import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * The seated forward fold of yoga, and the seated hamstring stretch. Held 20
 * s after a 2 s entry; provisional (WorkoutLying.KINDS).
 */
export const humanSportWorkoutSeatedFold: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["seatedFold"]
> = AutoMovieMotionHumanActionRow.of("seatedFold", WORKOUT_LAW, {
  kind: "seatedFold",
});
