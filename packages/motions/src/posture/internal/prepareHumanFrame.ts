import type {
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFramePrepared } from "../../internal/stair-contact/IHumanFramePrepared";
import { prepareHumanFrameRelative } from "../../internal/reference-frames/prepareHumanFrameRelative";
import { prepareHumanFrameWorld } from "../../internal/reference-frames/prepareHumanFrameWorld";

/*
 * Snapshot a fixed floor frame for repeated conversions. Later mutations of
 * the source origin or yaw do not change this prepared transform.
 * Parameter frame: The frame whose current scalar origin and heading are copied.
 * Returns: Bound forward, inverse and origin-free direction conversions, each
 * returning a fresh vector; point may explicitly supply another origin
 * under the same fixed heading.
 */
export function prepareHumanFrame(
  frame: IAutoMovieMotionHumanFrame,
): IHumanFramePrepared {
  const origin: IAutoMovieVector3 = {
    x: frame.origin.x,
    y: frame.origin.y,
    z: frame.origin.z,
  };
  const radians: number = (frame.yaw * Math.PI) / 180;
  const cosine: number = Math.cos(radians);
  const sine: number = Math.sin(radians);
  // The zero origin keeps the direction transform the point transform exactly.
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const world = prepareHumanFrameWorld(cosine, sine);
  return {
    point: (
      local: IAutoMovieVector3,
      at: IAutoMovieVector3 = origin,
    ): IAutoMovieVector3 => world(at, local),
    local: prepareHumanFrameRelative(origin, cosine, sine),
    direction: (local: IAutoMovieVector3): IAutoMovieVector3 =>
      world(zero, local),
  };
}
