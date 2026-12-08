import type {
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import type { IHumanRetiming } from "../action-admission/IHumanRetiming";
import { retimeHumanSpan } from "./retimeHumanSpan";

/**
 * What a posture's goals close from, moved in time: read at the second it stands
 * for.
 */
export function retimeHumanFits(
  fits: IAutoMovieMotionHumanPreparedFits,
  retiming: IHumanRetiming,
): IAutoMovieMotionHumanPreparedFits {
  const { offset, scale }: IHumanRetiming = retiming;
  return {
    near: (t: number): IAutoMovieMotionHumanResolveHumanPosture.INear =>
      fits.near((t - offset) / scale),
    ...(fits.legs === undefined
      ? {}
      : { legs: retimeHumanSpan(fits.legs, retiming) }),
  };
}
