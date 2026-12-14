import {
  AutoMovieCoreDefaultKeypointBones,
  AutoMovieCoreKinematics,
  AutoMovieCoreProjection,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePose,
  IAutoMoviePoseKeypoint,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * Prepare one placed rig's keypoint projection, deferring a preparation error
 * to the first read.
 */
export function prepareSidecarProjection(
  skeleton: IAutoMovieSkeleton,
  placement: IAutoMovieTransform,
): (
  pose: IAutoMoviePose,
  readView: () => AutoMovieCoreProjection.IPoseKeypointCamera,
) => IAutoMoviePoseKeypoint[] {
  try {
    const topology: IAutoMovieSkeletonTopology =
      AutoMovieCoreKinematics.indexSkeletonTopology(skeleton);
    const joints: AutoMovieHumanoidBone[] =
      AutoMovieCoreDefaultKeypointBones.filter(
        (bone: AutoMovieHumanoidBone): boolean =>
          topology.reachableBones.includes(bone),
      );
    const resolve = AutoMovieCoreKinematics.prepareResolvePoseMap(
      skeleton,
      undefined,
      undefined,
      topology,
      joints,
    );
    const project = AutoMovieCoreProjection.prepareScenePoseKeypoints(
      { joints },
      placement,
    );
    return (pose, readView): IAutoMoviePoseKeypoint[] =>
      project(resolve(pose), readView());
  } catch (error) {
    // Report rig preparation errors after that actor has sampled its pose.
    return (): never => {
      throw error;
    };
  }
}
