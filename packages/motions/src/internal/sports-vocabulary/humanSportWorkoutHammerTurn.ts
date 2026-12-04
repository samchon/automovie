import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * One turn of a hammer or discus thrower.
 */
export const humanSportWorkoutHammerTurn: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["hammerTurn"]
> = AutoMovieMotionHumanActionRow.of("hammerTurn", workout, {
  kind: "hammerTurn",
});
