import type { IAutoMovieMotionInfluence } from "@automovie/interface";

import { prepareInfluenceKeyWeight } from "../trunk-authoring/prepareInfluenceKeyWeight";
import type { IHumanTrunkPoseKneeShares } from "../trunk-pose/IHumanTrunkPoseKneeShares";

/** Keep the ankle and pelvis lead identical in a reach fit and on its tracks. */
export function prepareHumanTrunkCrouchShares(
  influence: IAutoMovieMotionInfluence,
  peaks: { ankle: number; pelvis: number },
): (time: number) => IHumanTrunkPoseKneeShares {
  const ankle: IAutoMovieMotionInfluence = {
    ...influence,
    rise: influence.rise * peaks.ankle,
    fall: influence.fall * peaks.ankle,
  };
  const pelvis: IAutoMovieMotionInfluence = {
    ...influence,
    rise: influence.rise * peaks.pelvis,
    fall: influence.fall * peaks.pelvis,
  };
  const kneeWeight: (t: number) => number =
    prepareInfluenceKeyWeight(influence);
  const ankleWeight: (t: number) => number =
    prepareInfluenceKeyWeight(ankle);
  const pelvisWeight: (t: number) => number =
    prepareInfluenceKeyWeight(pelvis);
  return (time: number): IHumanTrunkPoseKneeShares => ({
    knee: kneeWeight(time),
    ankle: ankleWeight(time),
    pelvis: pelvisWeight(time),
  });
}
