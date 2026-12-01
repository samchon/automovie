import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanJacobian, IAutoMovieVector3 } from "@automovie/interface";
import { HUMAN_JACOBIAN_ZERO } from "./HUMAN_JACOBIAN_ZERO";

/*
 * A point's velocity under a motion: a column of its point Jacobian.
 * Parameter motion: The motion.
 * Parameter bone: The bone the point rides on.
 * Parameter point: The point, world metres.
 * Returns: Metres per the variable's unit; nought when the motion does not
 * move the bone.
 */
export function humanJacobianVelocity(
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  bone: AutoMovieHumanoidBone,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  if (motion.moves !== null && !motion.moves.includes(bone)) return HUMAN_JACOBIAN_ZERO;
  return AutoMovieEngineVector3.add(
    motion.linear,
    AutoMovieEngineVector3.cross(motion.angular, point),
  );
}
