import type { IPrepareHumanAdaptiveKnotsSeededKnots } from "./IPrepareHumanAdaptiveKnotsSeededKnots";
import type { IPrepareHumanAdaptiveKnotsSeededProps } from "./IPrepareHumanAdaptiveKnotsSeededProps";
import { prepareHumanSeededKnotsResult } from "./prepareHumanSeededKnotsResult";

/**
 * AutoKnots where each evaluation is seeded from the knot before it, and a
 * sub-interval converges only where the caller's own condition holds too: a
 * solve whose answer continues its neighbour's (a branch kept, a swivel
 * continued). The initial knots are evaluated in ascending order, each from
 * the one before; a midpoint is evaluated from its sub-interval's first
 * knot.
 * Parameter props: The seeded function, its interval, the tolerance, the extra
 * condition and the limits.
 * Returns: The knots, each with its payload, and their trajectory.
 */
export function prepareHumanSeededKnots<T>(
  props: IPrepareHumanAdaptiveKnotsSeededProps<T>,
): IPrepareHumanAdaptiveKnotsSeededKnots<T> {
  return prepareHumanSeededKnotsResult(props).value;
}
