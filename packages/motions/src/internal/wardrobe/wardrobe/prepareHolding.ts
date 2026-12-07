import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { Path } from "./Path";

/**
 * The grip that brings the jacket in, stays until the jacket is worn and
 * returns over the interval after it.
 */
export function prepareHolding(
  bring: Path,
  arrival: number,
  back: Path,
  { start, end }: { start: number; end: number },
): Path {
  const returning: number = end - start;
  return (t: number): IAutoMovieRigidTransform =>
    t < start ? bring(t / arrival) : back((t - start) / returning);
}
