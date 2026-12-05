import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * The hurdler's hamstring stretch. Held 20 s after a 2 s entry; provisional
 * (WorkoutLying.KINDS).
 */
export const humanSportWorkoutHurdlerStretch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["hurdlerStretch"]
> = AutoMovieMotionHumanActionRow.of("hurdlerStretch", WORKOUT_LAW, {
  kind: "hurdlerStretch",
});
