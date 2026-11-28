import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotion,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Observe one existing keyframe's bone through the production
 * forward-kinematics owner and humanoid tables; this shared observer is not an
 * independent FK oracle.
 */
export function keyframeWorld(
  skeleton: IAutoMovieSkeleton,
  motion: IAutoMovieMotion,
  index: number,
  slot: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  return AutoMovieEngineKinematics.resolvePose(
    motion.keyframes[index]!.pose,
    skeleton,
    AutoMovieEngineHumanoidJointAxes,
    AutoMovieEngineHumanoidRestFrame,
  ).find(
    (
      b: ReturnType<typeof AutoMovieEngineKinematics.resolvePose>[number],
    ): boolean => b.bone === slot,
  )!.worldPosition;
}
