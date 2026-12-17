import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

import type { HumanTrunkPoseKneeAtShare } from "../trunk-pose/HumanTrunkPoseKneeAtShare";
import { prepareHumanTrunkCrouchShares } from "./prepareHumanTrunkCrouchShares";

/**
 * A crouch by a knee's flexion: the ankle and the pelvis each reach their peak
 * early in the descent and hold it, and the knee, the hips and the spine take
 * the whole of it. The ascent plays the descent reversed: the ankle and the
 * pelvis keep their peak until the last share of the fall their peak share
 * names, so the shank stays tilted over lifted heels until the body nears
 * upright, as it was when the descent left upright.
 */
export function prepareHumanTrunkCrouchBend(
  influence: IAutoMovieMotionInfluence,
  peaks: { ankle: number; pelvis: number },
  pitch: number,
  atShare: HumanTrunkPoseKneeAtShare,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const shares = prepareHumanTrunkCrouchShares(influence, peaks);
  return (posture, time) => atShare(posture, shares(time))(pitch);
}
