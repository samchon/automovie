import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { compileHumanTouch } from "./compileHumanTouch";

/**
 * Touch a named region or affordance with one or both hands. The approach,
 * stroke, hold and return follow the declared touch kind and effector.
 * A still fingertip touch to the performer's shoulder keeps the fingers
 * relaxed and brings the elbow forward.
 *
 * @param context The occurrence with its touch parameters.
 * @param repetition The fixed seconds per repetition for a measured touch row.
 * @returns The prepared touch with its contact and release events, or findings for its parameters or reach.
 */
export function prepareHumanTouch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  repetition?: number,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  return compileHumanTouch(context, { repetition });
}
