import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExercise,
} from "@automovie/interface";

import type { IStandingExerciseRow } from "./IStandingExerciseRow";
import { standingExerciseLegDrill } from "./standingExerciseLegDrill";

/**
 * Butt kicks' repetition: the thigh stays near upright, 10 degrees ahead of
 * the hip, while the knee folds to 120 degrees and the ankle points 20
 * degrees, so the heel swings up behind toward the buttock, as a running
 * drill on the spot (provisional; the knee is the historical workout table's
 * butt-kick key).
 *
 * @param context The standing entry and the drill.
 * @param tempo The spans.
 * @param top Seconds paused on top.
 * @returns The row.
 */
export function standingExerciseButtKicks(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanExercise.IParams>,
  tempo: IAutoMovieMotionHumanExercise.ITempo,
  top: number,
): IStandingExerciseRow {
  return standingExerciseLegDrill(context, tempo, top, [10, 120, -20]);
}
