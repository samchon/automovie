import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * A street rock with chest and head isolations.
 */
export const humanSportWorkoutStreetRock: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["streetRock"]
> = AutoMovieMotionHumanActionRow.of("streetRock", workout, {
  kind: "streetRock",
});
