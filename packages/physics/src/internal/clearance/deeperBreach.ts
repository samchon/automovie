import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { IClearanceBreach } from "./IClearanceBreach";

/** Take the deeper one of two breaches, the first of equal ones, or `null` when there is none. */
export function deeperBreach(
  first: IClearanceBreach | null,
  second: IClearanceBreach | null,
): IClearanceBreach | null {
  if (first === null || second === null) return first === null ? second : first;
  if (first.gapUpperBound !== second.gapUpperBound)
    return second.gapUpperBound < first.gapUpperBound ? second : first;
  // Two distinct projections in the same binary64 interval can have
  // identical rounded excesses as well as identical upper bounds.
  if (second.projection && first.projection)
    return AutoMovieGeometrySeparationOperations.compareSeparationGaps(
      second.projection, first.projection,
    ) < 0 ? second : first;
  return second.gapUpperBoundExclusive && !first.gapUpperBoundExclusive ? second : first;
}
