import type { IAutoMovieMotionHumanPosture, IAutoMoviePose } from "@automovie/interface";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";

/**
 * Use the displayed joints at an outgoing wall boundary to start the blend.
 */
export function prepareKey(
  context: AquaticPostureContext,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const { body } = context;
  const resolve = prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const shown: IAutoMoviePose = resolve(posture).pose;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of shown.joints)
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    return { ...posture, joints, limbs: {} };
  };
}
