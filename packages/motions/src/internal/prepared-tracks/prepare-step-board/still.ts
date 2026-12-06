import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { ZERO } from "../../reference-frames/ZERO";
import { ORIGIN as IDENTITY } from "../../reference-frames/ORIGIN";

/** Sample a stationary frame. */
export function still(transform: IAutoMovieRigidTransform = IDENTITY): IAutoMovieMotionFrameSample {
  return {
    transform,
    velocity: ZERO,
    angularVelocity: ZERO,
    acceleration: ZERO,
  };
}
