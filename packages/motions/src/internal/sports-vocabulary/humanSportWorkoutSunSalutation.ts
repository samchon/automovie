import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * The standing half of a sun salutation; the plank, the cobra and the dog
 * complete the flow as their own rows.
 */
export const humanSportWorkoutSunSalutation: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["sunSalutation"]
> = AutoMovieMotionHumanActionRow.of("sunSalutation", WORKOUT_LAW, {
  kind: "sunSalutation",
});
