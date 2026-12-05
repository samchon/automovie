import type {
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFrameRelative } from "./prepareHumanFrameRelative";

/**
 * A world point in the frame's local coordinates.
 *
 * @param frame The frame.
 * @returns The reader of `x` left, `y` up, `z` forward, metres, from the
 *   world point.
 */
export function prepareHumanFrameLocal(
  frame: IAutoMovieMotionHumanFrame,
): (world: IAutoMovieVector3) => IAutoMovieVector3 {
  const r: number = (frame.yaw * Math.PI) / 180;
  return prepareHumanFrameRelative(frame.origin, Math.cos(r), Math.sin(r));
}
