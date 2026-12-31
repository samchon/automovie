import type { IFlightWay } from "./IFlightWay";
import { keepsForces } from "./keepsForces";
import { measureDrift } from "./measureDrift";

/**
 * Estimate the drift of a free flight, unless it is proved to have none.
 *
 * @returns As `measureDrift` gives it, or `null` where the forces are proved to stay the same along each step.
 */
export function estimateDrift(
  given: Parameters<typeof measureDrift>[0],
  state: Float64Array,
  ways: readonly IFlightWay[],
): number | null {
  return ways.every((way) => keepsForces(given, way)) ? null : measureDrift(given, state, ways);
}
