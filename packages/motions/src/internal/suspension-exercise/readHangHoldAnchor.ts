import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import type { HangHoldAnchor } from "./HangHoldAnchor";

/**
 * The site or surface a hold's target is anchored on: the target itself, or
 * the frame an offset is taken from.
 *
 * @param target The hold's target.
 * @returns The anchor.
 */
export function readHangHoldAnchor(
  target: IAutoMovieMotionHumanBase.IHoldTarget,
): HangHoldAnchor {
  return target.type === "offset" ? target.of : target;
}
