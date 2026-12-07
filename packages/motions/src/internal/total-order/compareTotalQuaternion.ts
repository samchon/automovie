import type { IAutoMovieQuaternion } from "@automovie/interface";

import { compareTotalNumber } from "./compareTotalNumber";

/**
 * Two quaternions component by component, x, y, z then w, each in the IEEE
 * 754 total order. A rotation and its negation are distinct records.
 * Parameter a: The first quaternion.
 * Parameter b: The second quaternion.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where they are the same.
 */
export function compareTotalQuaternion(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): number {
  return (
    compareTotalNumber(a.x, b.x) ||
    compareTotalNumber(a.y, b.y) ||
    compareTotalNumber(a.z, b.z) ||
    compareTotalNumber(a.w, b.w)
  );
}
