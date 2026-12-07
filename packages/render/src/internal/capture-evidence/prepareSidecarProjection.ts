import {
  AutoMovieEngineDefaultKeypointBones,
  AutoMovieEngineKinematics,
  AutoMovieEngineProjection,
} from "@automovie/engine";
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
  readView: () => AutoMovieEngineProjection.IPoseKeypointCamera,
) => IAutoMoviePoseKeypoint[] {
  try {
    const topology: IAutoMovieSkeletonTopology =
      AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
    const joints: AutoMovieHumanoidBone[] =
      AutoMovieEngineDefaultKeypointBones.filter(
        (bone: AutoMovieHumanoidBone): boolean =>
          topology.reachableBones.includes(bone),
      );
    const resolve = AutoMovieEngineKinematics.prepareResolvePoseMap(
      skeleton,
      undefined,
      undefined,
      topology,
      joints,
    );
    const project = AutoMovieEngineProjection.prepareScenePoseKeypoints(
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
