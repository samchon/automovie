import type { IHumanKnotTimingLimit } from "./IHumanKnotTimingLimit";

/**
 * Each piece timed by TOPP-RA from rest to rest (`parametrizeHumanKnots`).
 */
export interface IPrepareHumanKnotTrajectoryOptimal {
  /**
   * The kind.
   */
  kind: "optimal";

  /**
   * Each knot interval's limits, one fewer than the knots.
   */
  segments: readonly IHumanKnotTimingLimit[];

  /**
   * Each knot's own limits, or null; none when absent.
   */
  knots?: readonly (IHumanKnotTimingLimit | null)[];

  /**
   * The greatest chord error of a grid interval, in the coordinates' units
   * (`IHumanKnotTimingProblem.precision`).
   */
  precision: number;

  /**
   * The greatest share of a limit the rate or acceleration may pass it by
   * between TOPP-RA's gridpoints (`IHumanKnotTimingProblem.overshoot`).
   */
  overshoot: number;
}
