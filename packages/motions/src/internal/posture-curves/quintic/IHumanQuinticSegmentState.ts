/** Position and derivatives per second at a sampled instant. */
export interface IHumanQuinticSegmentState {
  /**
   * The position.
   */
  position: number[];

  /**
   * The velocity, units per second.
   */
  velocity: number[];

  /**
   * The acceleration, units per second squared.
   */
  acceleration: number[];

  /**
   * The jerk, units per second cubed.
   */
  jerk: number[];
}
