import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanHandAxis,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanHandAxes } from "./IHumanHandAxes";
import { humanFramePoint } from "./humanFramePoint";
import { readHumanHandAxes } from "./readHumanHandAxes";

/*
 * Prepare a fixed hand's named axes for changing actual headings.
 * Parameter side: The unchanged acting hand; the ordinary right-side
 * fallback is preserved.
 * Returns: A fresh world vector for each named floor axis and requested
 * yaw in degrees. The local axis stays fixed and each query applies its
 * own heading.
 */
export function prepareHumanHandDirection(
  side: AutoMovieHumanSide,
): (
  yaw: number,
  direction: AutoMovieMotionHumanHandAxis,
) => IAutoMovieVector3 {
  const local: IHumanHandAxes = readHumanHandAxes(side);
  return (
    yaw: number,
    direction: AutoMovieMotionHumanHandAxis,
  ): IAutoMovieVector3 =>
    humanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw }, local[direction]);
}
