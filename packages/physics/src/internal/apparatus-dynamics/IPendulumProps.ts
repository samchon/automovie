/** A rigid body hanging from a fixed level axis, at one instant. */
export interface IPendulumProps {
  /**
   * Metres of the equivalent simple pendulum: the inertia about the axis over
   * the mass times the distance from the axis to the centre of mass.
   *
   * @exclusiveMinimum 0
   */
  readonly length: number;

  /** Radians of the centre of mass from straight below the axis. */
  readonly angle: number;

  /** Radians per second in the same sense. */
  readonly rate: number;
}
