import type { IPhaseTimingAxis } from "./IPhaseTimingAxis";

/**
 * The phases whose lengths already account for a time source. A cycle or
 * pin fixes their end, and an action-tempo phase already takes the occurrence's
 * tempo. Manner still scales ranged, aimed and free-space lengths.
 */
export function fixedPhaseLengths(
  lengths: readonly IPhaseTimingAxis[],
): string[] {
  return lengths
    .filter(
      (axis: IPhaseTimingAxis): boolean =>
        typeof axis.length === "object" &&
        axis.length !== null &&
        (axis.length.type === "cycle" ||
          axis.length.type === "at" ||
          axis.length.type === "action-tempo"),
    )
    .map((axis: IPhaseTimingAxis): string => axis.opening);
}
