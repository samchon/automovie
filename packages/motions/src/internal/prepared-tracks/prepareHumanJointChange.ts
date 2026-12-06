import {
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanChangeKey } from "./IHumanChangeKey";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";

/**
 * Prepare the additive difference of a joint at each key.
 *
 * Omit the joint track when every keyed difference is zero.
 */
export function prepareHumanJointChange(
  keys: readonly IHumanChangeKey[],
  bone: AutoMovieHumanoidBone,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const angles: readonly AutoMovieEngineMotionKeyCurve.IVectorKey[] = keys.map(
    ({
      type,
      time,
      changed,
      beneath,
    }: IHumanChangeKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
      const to: IAutoMovieMotionHumanPosture["joints"][AutoMovieHumanoidBone] =
        changed.joints[bone];
      const from: IAutoMovieMotionHumanPosture["joints"][AutoMovieHumanoidBone] =
        beneath.joints[bone];
      return {
        type,
        time,
        value: {
          x: (to?.[0] ?? 0) - (from?.[0] ?? 0),
          y: (to?.[1] ?? 0) - (from?.[1] ?? 0),
          z: (to?.[2] ?? 0) - (from?.[2] ?? 0),
        },
      };
    },
  );
  return angles.some(
    (key: AutoMovieEngineMotionKeyCurve.IVectorKey): boolean =>
      AutoMovieEngineVector3.length(key.value) > 0,
  )
    ? [
        prepareHumanJointTrack({
          start,
          end,
          bone,
          blend: "add",
          angles,
        }),
      ]
    : [];
}
