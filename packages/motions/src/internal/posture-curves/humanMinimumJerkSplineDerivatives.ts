import type {
  IHumanMinimumJerkSplineDerivatives,
} from "./IHumanMinimumJerkSplineDerivatives";
import {
  prepareHumanMinimumJerkSplineDerivatives,
} from "./prepareHumanMinimumJerkSplineDerivatives";

/**
 * Each via point's velocity and acceleration on the minimum-jerk path.
 * Parameter times: The points' seconds, strictly ascending.
 * Parameter x: Each point's coordinates.
 * Returns: Each point's velocity and acceleration, zero at both ends.
 */
export function humanMinimumJerkSplineDerivatives(
  times: readonly number[],
  x: readonly (readonly number[])[],
): IHumanMinimumJerkSplineDerivatives[] {
  return prepareHumanMinimumJerkSplineDerivatives(times)(x);
}
