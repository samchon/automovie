import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanJacobian, IAutoMovieVector3 } from "@automovie/interface";
import { HUMAN_JACOBIAN_ZERO } from "./HUMAN_JACOBIAN_ZERO";

/*
 * A segment's twist under a motion.
 * Parameter motion: The motion.
 * Parameter bone: The segment's bone.
 * Parameter origin: The bone's origin, world metres.
 * Returns: The segment's angular velocity and its origin's linear velocity;
 * nought when the motion does not move the bone.
 */
export function humanJacobianTwist(
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  bone: AutoMovieHumanoidBone,
  origin: IAutoMovieVector3,
): IAutoMovieMotionHumanJacobian.ITwist {
  if (motion.moves !== null && !motion.moves.includes(bone))
    return { angular: HUMAN_JACOBIAN_ZERO, linear: HUMAN_JACOBIAN_ZERO };
  return {
    angular: motion.angular,
    linear: AutoMovieEngineVector3.add(
      motion.linear,
      AutoMovieEngineVector3.cross(motion.angular, origin),
    ),
  };
}
