import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/*
 * Admit a whole pose in order.
 * Parameter body: The performer's body.
 * Returns: The admission of a whole pose.
 * What forward kinematics throws for the first malformed
 * record or root.
 */
export function prepareAdmitHumanLimbPose(
  body: IAutoMovieMotionHumanBody,
): (pose: IAutoMoviePose) => void {
  const admit: IHumanPoseBones = preparePoseBones(body, NONE);
  return (pose: IAutoMoviePose): void => {
    admit(pose);
  };
}

/*
 * No bone demanded: forward kinematics then admits every record and composes no
 * frame.
 */
const NONE: readonly AutoMovieHumanoidBone[] = [];
