/** Position and time derivatives prescribed at one endpoint. */
export interface IHumanQuinticSegmentBoundary {
  /**
   * The position.
   */
  position: readonly number[];

  /**
   * The velocity, units per second.
   */
  velocity: readonly number[];

  /**
   * The acceleration, units per second squared.
   */
  acceleration: readonly number[];
}
