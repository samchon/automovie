import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareHumanCurve } from "./prepareHumanCurve";

/**
 * A drive that rests at every key stays between the two physical stops of
 * each stroke. Retain them for bounded playback even when evaluating the
 * quintic in local seconds would round beyond a stop. A pass or a velocity
 * key needs the original polynomial and its tangents.
 */
export function prepareHumanDriveCurve(
  keys: readonly AutoMovieCoreMotionKeyCurve.IKey[],
  curve: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "scalar",
    keys,
  }),
): IAutoMovieMotionHumanPreparedCurve {
  if (keys.length < 2 || keys.some(({ type }) => type !== "stop")) return curve;
  const stops: [number, number, ...number[]] = [keys[0]!.value, keys[1]!.value];
  for (let i: number = 2; i < keys.length; ++i) stops.push(keys[i]!.value);
  return { ...curve, stops };
}
