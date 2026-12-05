import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * Sit-ups. Default 5 repetitions of 2 s after a 2.4 s entry; provisional
 * (WorkoutLying.KINDS).
 */
export const humanSportWorkoutSitUp: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["sitUp"]
> = AutoMovieMotionHumanActionRow.of("sitUp", WORKOUT_LAW, { kind: "sitUp" });
