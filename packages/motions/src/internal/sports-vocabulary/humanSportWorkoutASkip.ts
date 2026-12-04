import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { exercise } from "../../exercise/internal/exercise";
import { exercisePlan } from "../../exercise/internal/exercisePlan";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * The A-skip in place: the knees driven up in turn.
 */
export const humanSportWorkoutASkip: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["aSkip"]
> = AutoMovieMotionHumanActionRow.of(
  "aSkip",
  { ...exercise, plan: exercisePlan },
  {
    kind: "highKnees",
  },
);
