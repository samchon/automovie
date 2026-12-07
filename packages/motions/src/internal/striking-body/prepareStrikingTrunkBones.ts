import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";

/**
 * Bind the requested world bones and admit each posture with limb goals
 * cleared. Omit the demand to read all bones.
 */
export function prepareStrikingTrunkBones(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieResolvedBones {
  const frames: IHumanPoseBones = preparePoseBones(body, requested);
  const resolveAt: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieResolvedBones => {
    // The exact original complete admission/digit path with only limb goals
    // cleared.
    const pose: IAutoMoviePose = resolveAt({ ...posture, limbs: {} }).pose;
    return frames(pose);
  };
}
