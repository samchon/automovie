import type { IAutoMovieMotionHumanPreparedTrackBase } from "@automovie/interface";

import type { IHumanTrackKeys } from "../../compose/prepared/IHumanTrackKeys";
import { prepareHumanCurve } from "../../compose/prepared/prepareHumanCurve";

/*
 * A track's window and weight curve from its keys.
 */
export function prepareHumanTrackBase(
  keys: IHumanTrackKeys,
): IAutoMovieMotionHumanPreparedTrackBase {
  return {
    start: keys.start,
    end: keys.end,
    ...(keys.weight === undefined
      ? {}
      : { weight: prepareHumanCurve({ type: "scalar", keys: keys.weight }) }),
  };
}
