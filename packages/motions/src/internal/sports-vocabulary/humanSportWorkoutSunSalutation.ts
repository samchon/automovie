import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { workout } from "../../exercise/internal/workout";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * The standing half of a sun salutation; the plank, the cobra and the dog
 * complete the flow as their own rows.
 */
export const humanSportWorkoutSunSalutation: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["sunSalutation"]
> = AutoMovieMotionHumanActionRow.of("sunSalutation", workout, {
  kind: "sunSalutation",
});
