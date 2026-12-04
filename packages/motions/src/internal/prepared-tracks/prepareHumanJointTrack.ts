import type { IAutoMovieMotionHumanPreparedJoint } from "@automovie/interface";

import type { IHumanJointTrackKeys } from "./IHumanJointTrackKeys";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";

/** Prepare a joint's keyed flexion, abduction and twist in clinical degrees. */
export function prepareHumanJointTrack(
  keys: IHumanJointTrackKeys,
): IAutoMovieMotionHumanPreparedJoint {
  return {
    type: "joint",
    ...prepareHumanTrackBase(keys),
    bone: keys.bone,
    angles: prepareHumanCurve({ type: "vector", keys: keys.angles }),
    blend: keys.blend,
  };
}
