import type {
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameRelative } from "./humanFrameRelative";

/*
 * A world point in the frame's local coordinates.
 * Parameter frame: The frame.
 * Parameter world: The world point.
 * Returns: `x` left, `y` up, `z` forward, metres.
 */
export function humanFrameLocal(
  frame: IAutoMovieMotionHumanFrame,
  world: IAutoMovieVector3,
): IAutoMovieVector3 {
  const r: number = (frame.yaw * Math.PI) / 180;
  const c: number = Math.cos(r);
  const s: number = Math.sin(r);
  return humanFrameRelative(frame.origin, c, s, world);
}
