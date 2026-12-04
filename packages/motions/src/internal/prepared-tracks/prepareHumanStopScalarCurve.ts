import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { prepareHumanCurve } from "../../compose/prepared/prepareHumanCurve";

/** Keep an admitted two-key scalar's exact stops for bounded playback. */
export function prepareHumanStopScalarCurve(
  from: AutoMovieEngineMotionKeyCurve.IStopKey,
  to: AutoMovieEngineMotionKeyCurve.IStopKey,
): IAutoMovieMotionHumanPreparedCurve {
  return {
    ...prepareHumanCurve({ type: "scalar", keys: [from, to] }),
    stops: [from.value, to.value],
  };
}
