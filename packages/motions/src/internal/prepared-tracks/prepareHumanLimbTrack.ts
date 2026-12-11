import type { IAutoMovieMotionHumanPreparedLimb } from "@automovie/interface";

import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import { prepareHumanLimbTrackResult } from "./prepareHumanLimbTrackResult";

/** Prepare the limb track for callers requiring an admitted result. */
export function prepareHumanLimbTrack(
  props: IHumanLimbTrackKeys,
): IAutoMovieMotionHumanPreparedLimb {
  return requireHumanValidation(prepareHumanLimbTrackResult(props));
}
