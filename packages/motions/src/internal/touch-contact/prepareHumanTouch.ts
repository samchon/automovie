import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { prepareHumanTouchAction } from "./prepareHumanTouchAction";

/**
 * Touch a named region or affordance with one or both hands. The approach,
 * stroke, hold and return follow the declared touch kind and effector.
 * A still fingertip touch to the performer's shoulder keeps the fingers
 * relaxed and brings the elbow forward.
 *
 * @param context The occurrence with its touch parameters.
 * @param repetition The fixed seconds per repetition for a measured touch row.
 * @returns The prepared touch, with its contact and release events.
 * @throws {Error} When the touch parameters or reach
 *   cannot be admitted.
 */
export function prepareHumanTouch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  repetition?: number,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const prepared: ReturnType<typeof prepareHumanTouchAction> = prepareHumanTouchAction(context, repetition);
  if (!prepared.success) return prepared;
  const value: typeof prepared.value = prepared.value;
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    ...value,
    base: "success" in value.base ? value.base : { ...prepared, value: value.base },
    family: "touch",
  });
}
