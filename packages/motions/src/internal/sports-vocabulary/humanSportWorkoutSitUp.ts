import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Sit-ups. Default 5 repetitions of 2 s after a 2.4 s entry; provisional
 * (WorkoutLying.KINDS).
 */
export const humanSportWorkoutSitUp: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["sitUp"]
> = AutoMovieMotionHumanActionRow.of("sitUp", workout, { kind: "sitUp" });
