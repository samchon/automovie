import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * The seated forward fold of yoga, and the seated hamstring stretch. Held 20
 * s after a 2 s entry; provisional (WorkoutLying.KINDS).
 */
export const humanSportWorkoutSeatedFold: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["seatedFold"]
> = AutoMovieMotionHumanActionRow.of("seatedFold", workout, {
  kind: "seatedFold",
});
