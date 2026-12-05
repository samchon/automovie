import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * The cobra of yoga. Held 10 s after a 2.4 s entry; provisional
 * (WorkoutFloor.KINDS).
 */
export const humanSportWorkoutCobra: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["cobra"]
> = AutoMovieMotionHumanActionRow.of("cobra", WORKOUT_LAW, { kind: "cobra" });
