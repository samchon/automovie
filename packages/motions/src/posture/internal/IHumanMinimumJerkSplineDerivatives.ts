/*
 * Each via point's velocity and acceleration, per coordinate.
 */
export interface IHumanMinimumJerkSplineDerivatives {
  /*
   * Each point's velocity, coordinate units per second.
   */
  velocities: number[][];

  /*
   * Each point's acceleration, coordinate units per second squared.
   */
  accelerations: number[][];
}
