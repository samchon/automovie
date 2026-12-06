import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { Path } from "./Path";

/**
 * The grip that reaches the sleeve's near end and then passes through it.
 */
export function prepareCrossing(
  approach: Path,
  arrival: number,
  pass: Path,
  across: number,
): Path {
  return (t: number): IAutoMovieRigidTransform =>
    t < arrival ? approach(t / arrival) : pass((t - arrival) / across);
}
