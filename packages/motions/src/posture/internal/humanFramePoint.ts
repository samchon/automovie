import type {
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameWorld } from "./humanFrameWorld";

/*
 * A local point in world metres.
 * Parameter frame: The frame.
 * Parameter local: `x` left, `y` up, `z` forward, metres.
 * Returns: The world point.
 */
export function humanFramePoint(
  frame: IAutoMovieMotionHumanFrame,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  const r: number = (frame.yaw * Math.PI) / 180;
  const c: number = Math.cos(r);
  const s: number = Math.sin(r);
  return humanFrameWorld(frame.origin, c, s, local);
}
