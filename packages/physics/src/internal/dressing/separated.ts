import type { IAutoMovieSoftBounds } from "@automovie/interface";

export function separated(
  a: IAutoMovieSoftBounds,
  b: IAutoMovieSoftBounds,
  clearance: number,
): boolean {
  for (const axis of ["x", "y", "z"] as const)
    if (
      a.min[axis] - b.max[axis] > clearance ||
      b.min[axis] - a.max[axis] > clearance
    )
      return true;
  return false;
}
