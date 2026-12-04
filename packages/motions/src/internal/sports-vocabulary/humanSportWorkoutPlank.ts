import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * A plank on the straight arms. Held 30 s after a 1.5 s entry; provisional
 * (WorkoutFloor.KINDS).
 */
export const humanSportWorkoutPlank: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["plank"]
> = AutoMovieMotionHumanActionRow.of("plank", workout, { kind: "plank" });
