import type { IAutoMovieMotionHumanPreparedTrackBase } from "@automovie/interface";

import type { IHumanRetiming } from "../action-admission/IHumanRetiming";
import { retimeHumanCurve } from "./retimeHumanCurve";

/**
 * A track's window, weight and mask moved in time.
 */
export function retimeHumanTrackBase(
  track: IAutoMovieMotionHumanPreparedTrackBase,
  { offset, scale }: IHumanRetiming,
  onLoss?: () => void,
): IAutoMovieMotionHumanPreparedTrackBase {
  return {
    start: offset + scale * track.start,
    end: offset + scale * track.end,
    ...(track.weight === undefined
      ? {}
      : { weight: retimeHumanCurve(track.weight, offset, scale, onLoss) }),
    ...(track.mask === undefined
      ? {}
      : { mask: retimeHumanCurve(track.mask, offset, scale, onLoss) }),
  };
}
