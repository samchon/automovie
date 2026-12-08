/**
 * A stretch of a trajectory's knots, by index.
 */
export interface ITrajectoryHumanElbowPathStretch {
  /**
   * The first knot, the one the trajectory reached before the vanishing knot.
   */
  from: number;

  /**
   * The last knot, at or after the vanishing knot.
   */
  to: number;
}
