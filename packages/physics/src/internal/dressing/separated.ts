import type { IAutoMovieSoftBounds } from "@automovie/interface";

import { lowerSum } from "../clearance/lowerSum";

/**
 * Certify axis-aligned box separation beyond `clearance` using outward-rounded
 * binary64 gap lower bounds.
 */
export function separated(
  a: IAutoMovieSoftBounds,
  b: IAutoMovieSoftBounds,
  clearance: number,
): boolean {
  for (const axis of ["x", "y", "z"] as const)
    if (
      lowerSum(a.min[axis], -b.max[axis]) > clearance ||
      lowerSum(b.min[axis], -a.max[axis]) > clearance
    )
      return true;
  return false;
}
