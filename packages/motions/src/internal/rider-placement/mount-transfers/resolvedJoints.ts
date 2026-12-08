import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * Retain the rig's solved branch without a further endpoint fit.
 */
export function resolvedJoints(
  posture: IAutoMovieMotionHumanPosture,
  pose: IAutoMoviePose,
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of pose.joints)
    joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  return { ...posture, limbs: {}, joints };
}
