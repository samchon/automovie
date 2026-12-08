import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";

/**
 * A displayed pose as a posture of its joints alone; a pose with no root keeps
 * the posture's place and heading.
 */
export function humanBeneathPosed(
  pose: IAutoMoviePose,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of pose.joints)
    joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  return {
    ...(pose.root === null
      ? {
          root: posture.root,
          yaw: posture.yaw,
          pitch: posture.pitch,
          roll: posture.roll,
        }
      : {
          root: pose.root.translation,
          ...humanPostureHeadingAngles(pose.root.rotation),
        }),
    joints,
    limbs: {},
  };
}
