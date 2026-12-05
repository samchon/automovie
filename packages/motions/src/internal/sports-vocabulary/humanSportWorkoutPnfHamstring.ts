import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * A partner's hamstring stretch, the stretched person's part. Held 20 s after
 * a 2.4 s entry; provisional (WorkoutLying.KINDS).
 */
export const humanSportWorkoutPnfHamstring: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["pnfHamstring"]
> = AutoMovieMotionHumanActionRow.of("pnfHamstring", WORKOUT_LAW, {
  kind: "pnfHamstring",
});
