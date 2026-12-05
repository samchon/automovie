import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A bench press, without its bar and bench. Default 5 repetitions of 2.5 s
 * after a 2.4 s entry; provisional (WorkoutLying.KINDS).
 */
export const humanSportWorkoutBenchPress: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["benchPress"]
> = AutoMovieMotionHumanActionRow.of("benchPress", WORKOUT_LAW, {
  kind: "benchPress",
});
