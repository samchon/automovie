import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionWalk } from "../../templates/locomotion/walking/AutoMovieMotionWalk";

/** The first releases of a walk that a case declares for one side and the other one. */
export function openingOf(
  side: AutoMovieBodySide,
  leaves: string | null,
  other: string | null,
): AutoMovieMotionWalk.IOpening {
  return side === "left" ? { left: leaves, right: other } : { left: other, right: leaves };
}
