import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { HANDOFF } from "./HANDOFF";
import type { Running } from "./Running";

/**
 * Whether an overlay runs at a film second.
 */
export function prepareRunning({
  entryTime,
  end,
}: Pick<IAutoMovieMotionHumanSegment.IOverlay, "entryTime" | "end">): Running {
  // The next action's entry reads an overlay at the second that ends it, where
  // it hands its channels on.
  return (t: number, entering: number | undefined): boolean =>
    entryTime <= t &&
    (t < end || (entering === t && Math.abs(entering - end) <= HANDOFF));
}
