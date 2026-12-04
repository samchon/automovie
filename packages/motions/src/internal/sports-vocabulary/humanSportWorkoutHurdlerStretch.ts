import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * The hurdler's hamstring stretch. Held 20 s after a 2 s entry; provisional
 * (WorkoutLying.KINDS).
 */
export const humanSportWorkoutHurdlerStretch: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["hurdlerStretch"]
> = AutoMovieMotionHumanActionRow.of("hurdlerStretch", workout, {
  kind: "hurdlerStretch",
});
