import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";

/**
 * The placed knots and their trajectory.
 */
export interface IPrepareHumanAdaptiveKnotsKnots {
  /**
   * The knots' times, ascending.
   */
  times: readonly number[];

  /**
   * The function's values at the knots.
   */
  values: readonly (readonly number[])[];

  /**
   * The shared knot trajectory through them.
   */
  trajectory: IPrepareHumanKnotTrajectoryTrajectory;
}
