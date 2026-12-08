import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { ZERO } from "../../reference-frames/ZERO";

/** The evaluator's frame record for a track that reads a pose only. */
export function poseInput(
  transform: IAutoMovieRigidTransform,
): IAutoMovieMotionFrameSample {
  return {
    transform,
    velocity: ZERO,
    angularVelocity: ZERO,
    acceleration: ZERO,
  };
}
