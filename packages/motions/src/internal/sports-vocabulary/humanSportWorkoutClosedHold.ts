import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A ballroom closed hold.
 */
export const humanSportWorkoutClosedHold: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["closedHold"]
> = AutoMovieMotionHumanActionRow.of("closedHold", WORKOUT_LAW, {
  kind: "closedHold",
});
