import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { EXERCISE_NAME } from "../workout-planning/EXERCISE_NAME";
import { EXERCISE_INTERRUPTS } from "../workout-planning/EXERCISE_INTERRUPTS";
import { exercisePlan } from "../workout-planning/exercisePlan";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * The A-skip in place: the knees driven up in turn.
 */
export const humanSportWorkoutASkip: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["aSkip"]
> = AutoMovieMotionHumanActionRow.of(
  "aSkip",
  { name: EXERCISE_NAME, interrupts: EXERCISE_INTERRUPTS, plan: exercisePlan },
  {
    kind: "highKnees",
  },
);
