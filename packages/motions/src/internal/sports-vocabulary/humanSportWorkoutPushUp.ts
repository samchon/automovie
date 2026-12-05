import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { WORKOUT_LAW } from "../workout-planning/WORKOUT_LAW";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Exercises, stretches, yoga poses, dance holds and turns, and a few sport acts
 * under the names a screenplay uses, each a row of the workout law with its
 * kind fixed, or of a shipped law. A row leaves open the count (`reps`), a held
 * pose's `hold`, whether the body stays on its support (`stay`), a bar's place
 * and the manner.
 *
 * What a row shows and what its first pass leaves out is stated on its kind
 * (`WorkoutFloor`, `WorkoutStanding`, `WorkoutHanging`): equipment is not shown
 * and nothing is held. A flow (a sun salutation, a kata) is these rows in
 * sequence in the composition.
 *
 * A row's time is its kind's: an entry of 0.8 to 2.4 s, then the default count
 * of repetitions, each a few seconds of its steps, or one pose held for the
 * stated seconds. Each row states its own, all provisional. `reps` and `hold`
 * replace them.
 */
/**
 * Push-ups. Default 5 repetitions of 2 s after a 1.5 s entry; provisional
 * (WorkoutFloor.KINDS).
 */
export const humanSportWorkoutPushUp: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["sportWorkout"]["pushUp"]
> = AutoMovieMotionHumanActionRow.of("pushUp", WORKOUT_LAW, {
  kind: "pushUp",
});
