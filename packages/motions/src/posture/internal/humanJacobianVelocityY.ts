import type { IAutoMovieMotionHumanJacobian, AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";

/*
 * The world-Y component of velocity for a caller that needs height alone. It
 * uses the same affected-bone membership and cross/add grouping as velocity,
 * without forming its unused X/Z components or vector records.
 * Parameter motion: The completed coordinate motion.
 * Parameter bone: The bone carrying the point.
 * Parameter point: Its world point, metres.
 * Returns: Vertical metres per variable unit, or positive zero when
 * unaffected.
 */
export function humanJacobianVelocityY(
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  bone: AutoMovieHumanoidBone,
  point: IAutoMovieVector3,
): number {
  if (motion.moves !== null && !motion.moves.includes(bone)) return 0;
  return (
    motion.linear.y +
    (motion.angular.z * point.x - motion.angular.x * point.z)
  );
}
