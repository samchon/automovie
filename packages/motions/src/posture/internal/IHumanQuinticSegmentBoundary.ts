/*
 * One end's state, per coordinate, in the coordinates' own units.
 */
export interface IHumanQuinticSegmentBoundary {
  /*
   * The position.
   */
  position: readonly number[];

  /*
   * The velocity, units per second.
   */
  velocity: readonly number[];

  /*
   * The acceleration, units per second squared.
   */
  acceleration: readonly number[];
}
