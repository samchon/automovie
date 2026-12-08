import type {
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFrameWorld } from "./prepareHumanFrameWorld";

/**
 * A local point in world metres.
 *
 * @param frame The frame.
 * @returns The reader of the world point from `x` left, `y` up, `z` forward,
 *   metres.
 */
export function prepareHumanFramePoint(
  frame: IAutoMovieMotionHumanFrame,
): (local: IAutoMovieVector3) => IAutoMovieVector3 {
  const r: number = (frame.yaw * Math.PI) / 180;
  const origin: IAutoMovieVector3 = frame.origin;
  const world = prepareHumanFrameWorld(Math.cos(r), Math.sin(r));
  return (local: IAutoMovieVector3): IAutoMovieVector3 => world(origin, local);
}
