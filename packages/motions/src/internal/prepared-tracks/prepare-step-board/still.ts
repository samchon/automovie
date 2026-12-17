import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { ORIGIN as IDENTITY } from "../../reference-frames/ORIGIN";
import { ZERO } from "../../reference-frames/ZERO";

/** Sample a stationary frame. */
export function still(
  transform: IAutoMovieRigidTransform = IDENTITY,
): IAutoMovieMotionFrameSample {
  return {
    transform,
    velocity: ZERO,
    angularVelocity: ZERO,
    acceleration: ZERO,
  };
}
