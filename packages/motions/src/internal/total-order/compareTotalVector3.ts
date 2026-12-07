import type { IAutoMovieVector3 } from "@automovie/interface";

import { compareTotalNumber } from "./compareTotalNumber";

/**
 * Two vectors component by component, x, y then z, each in the IEEE 754 total
 * order.
 * Parameter a: The first vector.
 * Parameter b: The second vector.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where they are the same.
 */
export function compareTotalVector3(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  return (
    compareTotalNumber(a.x, b.x) ||
    compareTotalNumber(a.y, b.y) ||
    compareTotalNumber(a.z, b.z)
  );
}
