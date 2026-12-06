import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { HANDOFF } from "./HANDOFF";

/**
 * Match only a played predecessor's realized ending second.
 */
export function endsAt(
  overlay: Pick<IAutoMovieMotionHumanSegment.IOverlay, "entryTime" | "end">,
  time: number,
): boolean {
  return (
    overlay.end > overlay.entryTime && Math.abs(overlay.end - time) <= HANDOFF
  );
}
