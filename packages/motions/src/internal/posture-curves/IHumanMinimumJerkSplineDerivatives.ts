/**
 * A via point's velocity and acceleration on the minimum-jerk path, per
 * coordinate.
 */
export interface IHumanMinimumJerkSplineDerivatives {
  /**
   * The point's velocity, coordinate units per second.
   */
  velocity: number[];

  /**
   * The point's acceleration, coordinate units per second squared.
   */
  acceleration: number[];
}
