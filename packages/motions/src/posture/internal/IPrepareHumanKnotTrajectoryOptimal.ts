import type { HumanKnotTiming } from "./HumanKnotTiming";

/*
 * Each piece timed by TOPP-RA from rest to rest (`HumanKnotTiming`).
 */
export interface IPrepareHumanKnotTrajectoryOptimal {
  /*
   * The kind.
   */
  kind: "optimal";

  /*
   * Each knot interval's limits, one fewer than the knots.
   */
  segments: readonly HumanKnotTiming.ILimit[];

  /*
   * Each knot's own limits, or null; none when absent.
   */
  knots?: readonly (HumanKnotTiming.ILimit | null)[];

  /*
   * The greatest chord error of a grid interval, in the coordinates' units
   * (`HumanKnotTiming.IProblem.precision`).
   */
  precision: number;

  /*
   * The greatest share of a limit the rate or acceleration may pass it by
   * between TOPP-RA's gridpoints (`HumanKnotTiming.IProblem.overshoot`).
   */
  overshoot: number;
}
