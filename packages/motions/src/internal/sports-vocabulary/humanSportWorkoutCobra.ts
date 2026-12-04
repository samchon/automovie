import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * The cobra of yoga. Held 10 s after a 2.4 s entry; provisional
 * (WorkoutFloor.KINDS).
 */
export const humanSportWorkoutCobra: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["cobra"]
> = AutoMovieMotionHumanActionRow.of("cobra", workout, { kind: "cobra" });
