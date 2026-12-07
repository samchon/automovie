import type { AutoMovieHumanLimb } from "@automovie/interface";

import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";

/**
 * A curve's prepared knots and the swivel trajectory through them.
 */
export interface IPrepareHumanFreeCurvePrepared {
  /**
   * The origin's phase, 0 or 0.5.
   */
  pivot: number;

  /**
   * Each knot's ratio, ascending, the origin among them.
   */
  ratios: readonly number[];

  /**
   * Each knot's anchor.
   */
  anchors: readonly IHumanFreeCurveFitAnchor[];

  /**
   * The legs whose swivels are traced, in the trajectory's coordinate order.
   */
  limbs: readonly AutoMovieHumanLimb[];

  /**
   * Each knot's unwrapped swivels less its own, degrees: the whole turns the
   * trajectory adds to each leg's swivel there.
   */
  turns: readonly (readonly number[])[];

  /**
   * The minimum-jerk trajectory of the unwrapped swivels in phase.
   */
  trajectory: IPrepareHumanKnotTrajectoryTrajectory;
}
