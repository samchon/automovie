import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * The B-skip in place. Default 6 repetitions of 0.65 s after a 0 s entry;
 * provisional (WorkoutStanding.KINDS).
 */
export const humanSportWorkoutBSkip: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["bSkip"]
> = AutoMovieMotionHumanActionRow.of("bSkip", WORKOUT_LAW, { kind: "bSkip" });
