import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * One turn of a hammer or discus thrower.
 */
export const humanSportWorkoutHammerTurn: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["hammerTurn"]
> = AutoMovieMotionHumanActionRow.of("hammerTurn", WORKOUT_LAW, {
  kind: "hammerTurn",
});
