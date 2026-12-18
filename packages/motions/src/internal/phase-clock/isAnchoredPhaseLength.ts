import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

import type { AnchoredPhaseLength } from "./AnchoredPhaseLength";

/** Whether a phase's length depends on the second the phase opens at. */
export function isAnchoredPhaseLength(
  length: IAutoMovieMotionHumanPhases.Length,
): length is AnchoredPhaseLength {
  return (
    typeof length === "object" &&
    length !== null &&
    (length.type === "at" ||
      length.type === "cycle" ||
      length.type === "beat" ||
      length.type === "film" ||
      length.type === "reaction" ||
      length.type === "until")
  );
}
