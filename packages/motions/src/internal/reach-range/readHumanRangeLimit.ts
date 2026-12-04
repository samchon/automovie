import type { IAutoMovieMotionHumanRange } from "@automovie/interface";

import { prepareHumanRangeLimit } from "../../compose/internal/prepareHumanRangeLimit";

/** Read the default signed clinical endpoint for a named joint movement. */
export function readHumanRangeLimit(props: IAutoMovieMotionHumanRange.ILimit): number | null {
  return prepareHumanRangeLimit(props.bone)(props.motion);
}
