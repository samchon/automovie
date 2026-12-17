import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { compileHumanJointStops } from "../motion-compiler/composition/compileHumanJointStops";
import type { IHumanJointTrackKeys } from "./IHumanJointTrackKeys";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";

/**
 * Prepare a joint's keyed flexion, abduction and twist in clinical degrees.
 * Only an owner that just materialized plain keys and vectors may opt into
 * generated stops. Keep live and externally supplied keys on ordinary admission.
 */
export function prepareHumanJointTrack(
  keys: IHumanJointTrackKeys,
  angles?: IAutoMovieMotionHumanPreparedCurve | "generatedStops",
): IAutoMovieMotionHumanPreparedJoint {
  return {
    type: "joint",
    ...prepareHumanTrackBase(keys),
    bone: keys.bone,
    angles: angles === "generatedStops"
      ? generated(keys.angles)
      : (angles ?? prepareHumanCurve({ type: "vector", keys: keys.angles })),
    blend: keys.blend,
  };

  function generated(
    values: readonly AutoMovieCoreMotionKeyCurve.IVectorKey[],
  ): IAutoMovieMotionHumanPreparedCurve {
    return compileHumanJointStops(values)?.(
      (
        key: AutoMovieCoreMotionKeyCurve.IVectorKey,
      ): AutoMovieCoreMotionKeyCurve.IVectorKey["value"] => key.value,
    ) ?? prepareHumanCurve({ type: "vector", keys: values });
  }
}
