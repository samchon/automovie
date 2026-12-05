import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A plank on the straight arms. Held 30 s after a 1.5 s entry; provisional
 * (WorkoutFloor.KINDS).
 */
export const humanSportWorkoutPlank: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["plank"]
> = AutoMovieMotionHumanActionRow.of("plank", WORKOUT_LAW, { kind: "plank" });
