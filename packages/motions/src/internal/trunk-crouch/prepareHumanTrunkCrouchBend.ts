import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

import type { HumanTrunkPoseKneeAtShare } from "../trunk-pose/HumanTrunkPoseKneeAtShare";

/**
 * A crouch by a knee's flexion: the ankle and the pelvis each reach their peak
 * early in the descent and hold it, and the knee, the hips and the spine take
 * the whole of it. The ascent was not measured, so every joint returns on the
 * one fall.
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
  const ankle: IAutoMovieMotionInfluence = {
    ...influence,
    rise: influence.rise * peaks.ankle,
  };
  const pelvis: IAutoMovieMotionInfluence = {
    ...influence,
    rise: influence.rise * peaks.pelvis,
  };
  const kneeWeight: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(influence);
  const ankleWeight: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(ankle);
  const pelvisWeight: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(pelvis);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture =>
    atShare(posture, {
      knee: kneeWeight(t),
      ankle: ankleWeight(t),
      pelvis: pelvisWeight(t),
    })(pitch);
}
