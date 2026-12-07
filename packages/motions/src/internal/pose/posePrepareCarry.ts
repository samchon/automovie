import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareCarryHumanPosture } from "../body-kinematics/prepareCarryHumanPosture";

/**
 * Carry a posture rigidly with a frame that moved: its root and every limb
 * goal not attached to a bone go where the frame's motion takes them, and
 * its heading turns with the frame.
 */
export function posePrepareCarry(
  posture: IAutoMovieMotionHumanPosture,
  origin: IAutoMovieRigidTransform,
): (now: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture {
  return prepareCarryHumanPosture(origin)(posture);
}
