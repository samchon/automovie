/**
 * How a push on a place that goes with a frame of a rule reaches one of those that carry the frame, for each
 * share by which that one carries it.
 */
export interface ILoosePass {
  /**
   * Radians per second of the frame for each number of the velocity of that carrier, linear first and turning after
   * it, three rows of six, divided by its share.
   */
  readonly turns: Float64Array;

  /** From the origin that the rule gives the frame to the place of the push, metres. */
  readonly arm: readonly [number, number, number];

  /** From that carrier to where the push meets it, metres. */
  readonly lever: readonly [number, number, number];
}
