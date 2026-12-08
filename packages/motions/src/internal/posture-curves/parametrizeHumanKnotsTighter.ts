import type { IHumanKnotTimingLimit } from "./IHumanKnotTimingLimit";

/**
 * The tighter of two limits, coordinate by coordinate.
 */
export function parametrizeHumanKnotsTighter(
  a: IHumanKnotTimingLimit,
  b: IHumanKnotTimingLimit,
): IHumanKnotTimingLimit {
  return {
    velocity: Math.min(a.velocity, b.velocity),
    acceleration: Math.min(a.acceleration, b.acceleration),
  };
}
