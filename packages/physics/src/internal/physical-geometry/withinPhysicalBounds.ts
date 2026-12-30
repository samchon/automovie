import type { IAutoMovieSubjectBox } from "@automovie/interface";

import { upperSum } from "../clearance/upperSum";

/** Compare enclosing boxes. Geometry already rounded shape faces outward. */
export function withinPhysicalBounds(
  a: IAutoMovieSubjectBox,
  b: IAutoMovieSubjectBox,
  prediction: number,
): boolean {
  return (
    !apart(a.min.x, b.max.x, prediction) &&
    !apart(b.min.x, a.max.x, prediction) &&
    !apart(a.min.y, b.max.y, prediction) &&
    !apart(b.min.y, a.max.y, prediction) &&
    !apart(a.min.z, b.max.z, prediction) &&
    !apart(b.min.z, a.max.z, prediction)
  );
}

function apart(low: number, high: number, prediction: number): boolean {
  if (low <= high) return false;
  // An exact gap exceeds a binary64 prediction iff its least binary64
  // upper bound does. Only a rounded tie can need the subtraction tail.
  const gap = low - high;
  return (
    gap > prediction ||
    (gap === prediction && upperSum(low, -high) > prediction)
  );
}
