import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

import type { IPhaseTimingAxis } from "./IPhaseTimingAxis";
import { isAnchoredPhaseLength } from "./isAnchoredPhaseLength";

/**
 * The phases whose lengths already account for a time source. An anchored
 * length fixes the phase's end, and an action-tempo phase already takes the
 * occurrence's tempo, whole or in part. Manner still scales ranged, aimed and
 * free-space lengths.
 */
export function fixedPhaseLengths(
  lengths: readonly IPhaseTimingAxis[],
): string[] {
  return lengths
    .filter(({ length }: IPhaseTimingAxis): boolean => fixed(length))
    .map((axis: IPhaseTimingAxis): string => axis.opening);
}

function fixed(length: IAutoMovieMotionHumanPhases.Length): boolean {
  if (isAnchoredPhaseLength(length)) return true;
  if (typeof length !== "object" || length === null) return false;
  return length.type === "part" || length.type === "split"
    ? fixed(length.of)
    : length.type === "action-tempo";
}
